import { _decorator, Component, Enum, Node, tween, TweenEasing, Vec3 } from 'cc';
import { ScaleByOrientation } from './ScaleByOrientation';
const { ccclass, property } = _decorator;

enum BounceEasing {
    SMOOTH = 0,
    BACK_OUT = 1,
    QUAD_OUT = 2,
    ELASTIC_OUT = 3,
    LINEAR = 4,
}

@ccclass('ButtonBounceManager')
export class ButtonBounceManager extends Component {
    @property({ type: Node, tooltip: 'Нода, к которой применяется баунс. Если не задана, используется текущая нода.' })
    targetNode: Node = null!;

    @property({ tooltip: 'Пересчитывать базовый scale при каждом включении компонента.' })
    recaptureBaseScaleOnEnable: boolean = true;

    @property({ tooltip: 'Задержка перед первым циклом, сек.' })
    startDelay: number = 0;

    @property({ tooltip: 'Пауза между циклами баунса, сек.' })
    cycleDelay: number = 0.2;

    @property({ tooltip: 'Во сколько раз увеличить scale на пике баунса относительно стартового.' })
    pulseScaleMultiplier: number = 1.08;

    @property({ tooltip: 'Длительность увеличения, сек.' })
    expandDuration: number = 0.18;

    @property({ tooltip: 'Длительность возврата через лёгкое сжатие, сек.' })
    settleDuration: number = 0.2;

    @property({ type: Enum(BounceEasing), tooltip: 'Easing для увеличения.' })
    expandEasing: BounceEasing = BounceEasing.BACK_OUT;

    @property({ type: Enum(BounceEasing), tooltip: 'Easing для возврата.' })
    settleEasing: BounceEasing = BounceEasing.SMOOTH;

    private _baseScale: Vec3 = new Vec3(1, 1, 1);
    private _loopToken = 0;
    private _started = false;

    protected start(): void {
        this._started = true;
        this.captureBaseScale();
        this.startBounceLoop();
    }

    protected onEnable(): void {
        if (this.recaptureBaseScaleOnEnable) {
            this.captureBaseScale();
        }

        if (!this._started) {
            return;
        }

        this.startBounceLoop();
    }

    protected onDisable(): void {
        this.stopBounceLoop(true);
    }

    protected onDestroy(): void {
        this.stopBounceLoop(false);
    }

    private getTargetNode(): Node | null {
        if (this.targetNode && this.targetNode.isValid) {
            return this.targetNode;
        }
        if (this.node && this.node.isValid) {
            return this.node;
        }
        return null;
    }

    private captureBaseScale(): void {
        const target = this.getTargetNode();
        if (!target) {
            return;
        }

        // Если на этой же ноде есть ScaleByOrientation — именно он источник истины для базового scale.
        const sbo = target.getComponent(ScaleByOrientation);
        if (sbo) {
            sbo.applyNow();
            const s = sbo.getCurrentScale();
            const sxSign = target.scale.x < 0 ? -1 : 1;
            const sySign = target.scale.y < 0 ? -1 : 1;
            this._baseScale = new Vec3(s * sxSign, s * sySign, target.scale.z);
            target.setScale(this._baseScale);
            return;
        }

        this._baseScale = target.scale.clone();
    }

    private startBounceLoop(): void {
        const target = this.getTargetNode();
        if (!target) {
            return;
        }

        this.stopBounceLoop(true);

        const token = ++this._loopToken;
        this.runBounceLoop(token);
    }

    private stopBounceLoop(resetScale: boolean): void {
        this._loopToken++;

        const target = this.getTargetNode();
        if (!target) {
            return;
        }

        tween(target).stop();

        if (resetScale) {
            target.setScale(this._baseScale);
        }
    }

    private async runBounceLoop(token: number): Promise<void> {
        const target = this.getTargetNode();
        if (!target) {
            return;
        }

        if (this.startDelay > 0) {
            await this.waitSeconds(this.startDelay);
        }

        while (this.canContinue(token)) {
            target.setScale(this._baseScale);

            await this.playBounceCycle(target);
            if (!this.canContinue(token)) {
                break;
            }

            if (this.cycleDelay > 0) {
                await this.waitSeconds(this.cycleDelay);
            }
        }
    }

    private playBounceCycle(target: Node): Promise<void> {
        const peakScale = this.multiplyScale(this._baseScale, this.pulseScaleMultiplier);

        return new Promise<void>((resolve) => {
            tween(target)
                .to(this.expandDuration, { scale: peakScale }, { easing: this.getEasingName(this.expandEasing) })
                .to(this.settleDuration, { scale: this._baseScale.clone() }, { easing: this.getEasingName(this.settleEasing) })
                .call(() => resolve())
                .start();
        });
    }

    private multiplyScale(scale: Vec3, multiplier: number): Vec3 {
        return new Vec3(
            scale.x * multiplier,
            scale.y * multiplier,
            scale.z * multiplier
        );
    }

    private getEasingName(easing: BounceEasing): TweenEasing {
        switch (easing) {
            case BounceEasing.LINEAR:
                return 'linear';
            case BounceEasing.BACK_OUT:
                return 'backOut';
            case BounceEasing.QUAD_OUT:
                return 'quadOut';
            case BounceEasing.ELASTIC_OUT:
                return 'elasticOut';
            case BounceEasing.SMOOTH:
            default:
                return 'sineInOut';
        }
    }

    private waitSeconds(seconds: number): Promise<void> {
        return new Promise((resolve) => {
            this.scheduleOnce(() => resolve(), seconds);
        });
    }

    private canContinue(token: number): boolean {
        return token === this._loopToken && this.enabledInHierarchy && !!this.node && this.node.isValid;
    }
}
