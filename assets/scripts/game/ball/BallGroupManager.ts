import { _decorator, Component, instantiate, Node, Prefab, Rect, Vec2 } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { BallController } from '../entities/BallController';
const { ccclass, property } = _decorator;

/**
 * Доп. шары от бонуса +Ball. Основной шар с инспектора — primaryBall.
 * Жизнь теряется только когда не осталось «летящих» шаров и никто не сидит на доске.
 */
@ccclass('BallGroupManager')
export class BallGroupManager extends Component {
    @property({ type: BallController, tooltip: 'Главный шар со сцены' })
    public primaryBall: BallController | null = null;

    @property({ type: Prefab, tooltip: 'Префаб шара для +Ball (должен содержать BallController)' })
    public extraBallPrefab: Prefab | null = null;

    @property({ type: Node, tooltip: 'Родитель для клонов (по умолчанию — родитель primary)' })
    public extrasParent: Node | null = null;

    @property({ tooltip: 'Максимум дополнительных шаров одновременно' })
    public maxExtraBalls: number = 3;

    private _extras: BallController[] = [];

    private isBallValid(b: BallController | null | undefined): b is BallController {
        return !!b && !!b.node && b.node.isValid;
    }

    onLoad() {
        EventManager.on(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
    }

    start() {
        if (this.primaryBall) {
            this.primaryBall.ballGroup = this;
        }
    }

    onDestroy() {
        EventManager.off(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
        this.clearExtras();
        if (this.primaryBall) {
            this.primaryBall.ballGroup = null;
        }
    }

    private onLevelLoaded() {
        this.clearExtras();
    }

    public clearExtras() {
        for (const b of this._extras) {
            if (b?.node?.isValid) b.node.destroy();
        }
        this._extras.length = 0;
    }

    /** Для геймплейных правил (например, не спавнить бонусы из блоков, пока активен огненный шар). */
    public isAnyFireballActive(): boolean {
        if (this.primaryBall?.node?.isValid && this.primaryBall.isFireballActive()) return true;
        for (const e of this._extras) {
            if (e?.node?.isValid && e.isFireballActive()) return true;
        }
        return false;
    }

    /**
     * Если в полёте больше одного шара — оставляет один «удобнее отбить»:
     * приоритет летящему вниз к доске и ближе к центру/верху доски; при равенстве — основной шар.
     */
    public consolidateFlyingBallsToSingleMostCatchable() {
        const primary = this.primaryBall;
        if (!this.isBallValid(primary)) return;

        const flying: BallController[] = [];
        if (primary.isFlying()) flying.push(primary);
        for (const e of this._extras) {
            if (this.isBallValid(e) && e.isFlying()) flying.push(e);
        }
        // На всякий случай: если primary внезапно стал невалидным — вычищаем.
        for (let i = flying.length - 1; i >= 0; i--) {
            if (!this.isBallValid(flying[i])) flying.splice(i, 1);
        }
        if (flying.length <= 1) return;

        const keeper = this.pickEasiestFlyingBall(flying);
        if (!keeper?.node?.isValid) return;

        this._extras = this._extras.filter((e) => e && e !== keeper && e.node?.isValid);
        if (keeper !== primary) {
            this.primaryBall = keeper;
        }

        for (const b of flying) {
            if (b === keeper) continue;
            if (b?.node?.isValid) b.node.destroy();
        }

        this._extras = this._extras.filter((e) => e?.node?.isValid);
    }

    private pickEasiestFlyingBall(flying: BallController[]): BallController {
        const ref = (this.isBallValid(this.primaryBall) ? this.primaryBall : null) ?? flying[0];
        const pr = ref.getPaddleWorldAabb();
        let best = flying[0];
        let bestScore = -1e18;
        for (const b of flying) {
            if (!this.isBallValid(b)) continue;
            let s = this.scoreCatchability(b, pr);
            if (b === this.primaryBall) s += 0.25;
            if (s > bestScore) {
                bestScore = s;
                best = b;
            }
        }
        return best;
    }

    private scoreCatchability(b: BallController, paddleRect: Rect | null): number {
        if (!this.isBallValid(b)) return -1e18;
        const v = b.getFlightVelocity();
        let s = 0;
        if (v.y < -40) s += 5000;
        else if (v.y < 0) s += 3500;
        else if (v.y > 40) s -= 2000;

        const p = b.node.worldPosition;
        const r = b.getHitRadius();
        if (paddleRect) {
            const ballBottom = p.y - r;
            const gap = ballBottom - paddleRect.yMax;
            s -= Math.abs(gap) * 2.5;
            if (gap <= 120 && gap >= -40) s += 1200;
            const cx = paddleRect.x + paddleRect.width * 0.5;
            s -= Math.abs(p.x - cx) * 0.35;
        } else {
            const pr2 = ((this.isBallValid(this.primaryBall) ? this.primaryBall : null) ?? b).getPaddleWorldAabb();
            if (pr2) {
                const ballBottom = p.y - r;
                const gap = ballBottom - pr2.yMax;
                s -= Math.abs(gap) * 2.5;
                if (gap <= 120 && gap >= -40) s += 1200;
                const cx = pr2.x + pr2.width * 0.5;
                s -= Math.abs(p.x - cx) * 0.35;
            }
        }
        return s;
    }

    public spawnExtraBall(): boolean {
        const primary = this.primaryBall;
        if (!primary || !this.extraBallPrefab) return false;
        if (this._extras.length >= Math.max(0, Math.floor(this.maxExtraBalls))) return false;

        const parent = this.extrasParent ?? primary.node.parent ?? this.node;
        const node = instantiate(this.extraBallPrefab);
        parent.addChild(node);

        const bc = node.getComponent(BallController);
        if (!bc) {
            node.destroy();
            return false;
        }

        bc.copyBootstrapFrom(primary);
        bc.ballGroup = this;
        bc.clearBonusCombatState();

        const spawnWp = primary.computeSpawnWorldForExtraBall(bc.getHitRadius());
        node.setWorldPosition(spawnWp);

        // Сразу в полёт к сетке: вверх + небольшой случайный X
        const dir = new Vec2((Math.random() * 2 - 1) * 0.22, 1).normalize();
        if (dir.y < 0.25) dir.y = 0.25;
        dir.normalize();
        bc.launchWithDirection(dir);

        this._extras.push(bc);
        return true;
    }

    /** Количество живых шаров на сцене (primary + extras), без учёта "летит/сидит". */
    public getAliveBallCount(): number {
        let n = 0;
        if (this.primaryBall?.node?.isValid) n += 1;
        for (const e of this._extras) {
            if (e?.node?.isValid) n += 1;
        }
        return n;
    }

    /** @internal вызывается из BallController.onLost */
    public onBallLost(ball: BallController, wasFlying: boolean) {
        if (!wasFlying) return;

        const flyingOthers = this.countFlyingBallsExcluding(ball);
        const anyAttached = this.anyBallAttachedExcluding(ball);

        if (flyingOthers > 0) {
            if (ball === this.primaryBall) {
                // Нельзя снова сажать primary на доску, пока в полёте остаётся другой шар —
                // иначе два шара + READY/PLAYING ломают запуск.
                this.replaceLostPrimaryWithFlyingExtra(ball);
            } else {
                this.removeExtra(ball);
            }
            // Страховка: иногда из-за гонок с бонусами/консолидацией может получиться,
            // что в сцене не осталось ни летящих, ни сидящих на доске шаров.
            // Тогда нужно всё равно инициировать обработку BALL_LOST.
            if (!this.hasAnyBallFlyingOrAttached()) {
                EventManager.emit(GameEvents.BALL_LOST);
            }
            return;
        }

        if (anyAttached) {
            if (ball !== this.primaryBall) {
                this.removeExtra(ball);
            } else {
                // Primary выпал, но на доске уже сидит другой шар (липкий и т.п.) — не дублировать.
                this.replaceLostPrimaryWhenAnotherAttached(ball);
            }
            if (!this.hasAnyBallFlyingOrAttached()) {
                EventManager.emit(GameEvents.BALL_LOST);
            }
            return;
        }

        if (ball !== this.primaryBall) {
            this.removeExtra(ball);
        }

        EventManager.emit(GameEvents.BALL_LOST);
    }

    private hasAnyBallFlyingOrAttached(): boolean {
        if (this.primaryBall?.node?.isValid) {
            if (this.primaryBall.isFlying()) return true;
            if (this.primaryBall.isAttachedToPaddle()) return true;
        }
        for (const e of this._extras) {
            if (!e?.node?.isValid) continue;
            if (e.isFlying()) return true;
            if (e.isAttachedToPaddle()) return true;
        }
        return false;
    }

    /** Упал основной шар, в полёте остаётся extra — делаем его primary, старую ноду убираем. */
    private replaceLostPrimaryWithFlyingExtra(lostPrimary: BallController) {
        const idx = this._extras.findIndex((e) => e && e.node?.isValid && e.isFlying());
        if (idx < 0) {
            return;
        }
        const newPrimary = this._extras[idx]!;
        this._extras.splice(idx, 1);
        this.primaryBall = newPrimary;
        if (lostPrimary?.node?.isValid && lostPrimary !== newPrimary) {
            lostPrimary.node.destroy();
        }
    }

    /** Упал primary, другой шар уже на доске: оставляем сидящего primary, теряем ноду упавшего. */
    private replaceLostPrimaryWhenAnotherAttached(lostPrimary: BallController) {
        const attached = this._extras.find((e) => e && e.node?.isValid && e.isAttachedToPaddle());
        if (attached) {
            this._extras = this._extras.filter((e) => e && e !== attached);
            this.primaryBall = attached;
            if (lostPrimary?.node?.isValid) lostPrimary.node.destroy();
            return;
        }
        if (lostPrimary?.node?.isValid) lostPrimary.attachToPaddle();
    }

    private removeExtra(b: BallController) {
        const i = this._extras.indexOf(b);
        if (i >= 0) this._extras.splice(i, 1);
        if (b?.node?.isValid) b.node.destroy();
    }

    private countFlyingBallsExcluding(exclude: BallController): number {
        let n = 0;
        if (this.primaryBall && this.primaryBall !== exclude && this.primaryBall.isFlying()) n++;
        for (const e of this._extras) {
            if (e && e !== exclude && e.isFlying()) n++;
        }
        return n;
    }

    private anyBallAttachedExcluding(exclude: BallController): boolean {
        if (this.primaryBall && this.primaryBall !== exclude && this.primaryBall.isAttachedToPaddle()) return true;
        for (const e of this._extras) {
            if (e && e !== exclude && e.isAttachedToPaddle()) return true;
        }
        return false;
    }
}
