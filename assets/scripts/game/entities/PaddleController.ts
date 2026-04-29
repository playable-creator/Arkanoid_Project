import { _decorator, Component, Node, UITransform, Vec3, view } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
const { ccclass, property } = _decorator;

@ccclass('PaddleController')
export class PaddleController extends Component {
    @property({ tooltip: 'Родитель-нода игрового поля (обычно Canvas/Field). Нужна для конвертации screen->local.' })
    public fieldRoot: Node | null = null;

    @property({ tooltip: 'Автоматически ограничивать X по краям экрана/Canvas с учётом ширины доски (используется только если clampContainer не задан)' })
    public clampToScreenEdges: boolean = true;

    @property({
        type: Node,
        tooltip:
            'Контейнер, внутри которого нужно зажимать доску по X. Если задан — clamp считается по его UITransform (в локальных координатах fieldRoot).',
    })
    public clampContainer: Node | null = null;

    @property({ tooltip: 'Внутренний отступ от краёв clampContainer (локальные единицы)' })
    public clampPaddingX: number = 0;

    @property({ tooltip: 'Ручной min X (используется только если clampToScreenEdges = false)' })
    public minX: number = -350;

    @property({ tooltip: 'Ручной max X (используется только если clampToScreenEdges = false)' })
    public maxX: number = 350;

    @property({ tooltip: 'Плавность движения (0..1), 1 = мгновенно' })
    public followLerp: number = 1;

    @property({ tooltip: 'Разрешить реагировать на input:drag-x' })
    public inputEnabled: boolean = false;

    private _targetX: number = 0;
    private _runtimeMinX: number = -350;
    private _runtimeMaxX: number = 350;

    onLoad() {
        EventManager.on(GameEvents.INPUT_DRAG_X, this.onDragX, this);
        EventManager.on(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouch, this);
    }

    onDestroy() {
        EventManager.off(GameEvents.INPUT_DRAG_X, this.onDragX, this);
        EventManager.off(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouch, this);
    }

    update(dt: number) {
        if (!this.inputEnabled) return;

        this.updateRuntimeBounds();

        const p = this.node.position;
        const t = this.clampX(this._targetX);
        const k = Math.max(0, Math.min(1, this.followLerp));
        const nextX = k >= 1 ? t : (p.x + (t - p.x) * k);
        this.node.setPosition(new Vec3(nextX, p.y, p.z));
    }

    public setInputEnabled(enabled: boolean) {
        this.inputEnabled = enabled;
    }

    public setXImmediate(localX: number) {
        this.updateRuntimeBounds();
        const p = this.node.position;
        this._targetX = localX;
        this.node.setPosition(new Vec3(this.clampX(localX), p.y, p.z));
    }

    private onFirstTouch(payload: { xScreen: number; yScreen: number; xUi?: number; yUi?: number }) {
        if (!this.inputEnabled) return;
        const localX = this.screenToFieldLocalX(payload.xScreen, payload.yScreen, payload.xUi, payload.yUi);
        // В READY/первом касании хотим "чётко" попасть под палец.
        this.setXImmediate(localX);
    }

    private onDragX(payload: { xScreen: number; yScreen: number; xUi?: number; yUi?: number }) {
        if (!this.inputEnabled) return;
        const localX = this.screenToFieldLocalX(payload.xScreen, payload.yScreen, payload.xUi, payload.yUi);
        this._targetX = localX;
    }

    private screenToFieldLocalX(xScreen: number, yScreen: number, xUi?: number, yUi?: number): number {
        // В Cocos при адаптиве/viewport screen координаты могут не совпадать с UI (Canvas) координатами.
        // Поэтому приоритетно используем UILocation.
        const size = view.getVisibleSize();
        const w = Math.max(1, size.width);
        const x = (xUi ?? xScreen) - w * 0.5;
        void yScreen;
        void yUi;
        return x + this.getAnchorCenterOffsetX();
    }

    private clampX(x: number) {
        const hasContainer = !!(this.clampContainer && this.clampContainer.getComponent(UITransform));
        const useRuntime = hasContainer || this.clampToScreenEdges;
        const minX = useRuntime ? this._runtimeMinX : this.minX;
        const maxX = useRuntime ? this._runtimeMaxX : this.maxX;
        return Math.max(minX, Math.min(maxX, x));
    }

    private updateRuntimeBounds() {
        const paddleUI = this.node.getComponent(UITransform);

        const paddleWidth = paddleUI ? (paddleUI.contentSize.width * Math.abs(this.node.scale.x)) : 0;
        const anchorX = paddleUI ? paddleUI.anchorPoint.x : 0.5;
        const leftExtent = paddleWidth * anchorX;
        const rightExtent = paddleWidth * (1 - anchorX);

        // 1) Если задан clampContainer — используем его границы (точно то, что нужно для контейнера уровня).
        const container = this.clampContainer;
        const containerUI = container ? container.getComponent(UITransform) : null;
        if (container && containerUI) {
            // Границы контейнера берём в world, затем переводим в локальные координаты родителя ракетки.
            // Это корректно работает при вложенности/смещениях/масштабах/поворотах.
            const space = this.node.parent ?? this.fieldRoot;
            if (space) {
                const w = containerUI.contentSize.width;
                const a = containerUI.anchorPoint.x;
                const leftLocal = new Vec3(-a * w + this.clampPaddingX, 0, 0);
                const rightLocal = new Vec3((1 - a) * w - this.clampPaddingX, 0, 0);

                const leftWorld = containerUI.convertToWorldSpaceAR(leftLocal);
                const rightWorld = containerUI.convertToWorldSpaceAR(rightLocal);

                const leftInSpace = new Vec3();
                const rightInSpace = new Vec3();
                space.inverseTransformPoint(leftInSpace, leftWorld);
                space.inverseTransformPoint(rightInSpace, rightWorld);

                const left = Math.min(leftInSpace.x, rightInSpace.x);
                const right = Math.max(leftInSpace.x, rightInSpace.x);

                this._runtimeMinX = left + leftExtent;
                this._runtimeMaxX = right - rightExtent;
            } else {
                // Если вообще нет подходящего пространства — падаем обратно на экран.
                const size = view.getVisibleSize();
                const halfW = Math.max(1, size.width) * 0.5;
                this._runtimeMinX = -halfW + leftExtent;
                this._runtimeMaxX = halfW - rightExtent;
            }
            // done
        } else if (this.clampToScreenEdges) {
            // 2) Фоллбек: границы = края видимой области (centered) минус половина доски.
            const size = view.getVisibleSize();
            const halfW = Math.max(1, size.width) * 0.5;
            this._runtimeMinX = -halfW + leftExtent;
            this._runtimeMaxX = halfW - rightExtent;
        } else {
            // 3) Ручные границы (если контейнер не задан и clamp по экрану выключен)
            this._runtimeMinX = this.minX;
            this._runtimeMaxX = this.maxX;
        }

        // На всякий случай (если paddle шире root).
        if (this._runtimeMinX > this._runtimeMaxX) {
            const mid = (this._runtimeMinX + this._runtimeMaxX) * 0.5;
            this._runtimeMinX = mid;
            this._runtimeMaxX = mid;
        }
    }

    private getAnchorCenterOffsetX(): number {
        const paddleUI = this.node.getComponent(UITransform);
        if (!paddleUI) return 0;
        const width = paddleUI.contentSize.width * Math.abs(this.node.scale.x);
        const anchorX = paddleUI.anchorPoint.x;
        // Если anchorX=0 (позиция - левый край), то до центра надо +width/2.
        // Если anchorX=1 (позиция - правый край), то до центра надо -width/2.
        return (0.5 - anchorX) * width;
    }
}

