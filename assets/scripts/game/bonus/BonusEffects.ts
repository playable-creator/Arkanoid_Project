import { _decorator, Component, Node, tween, UIOpacity, UITransform, Sprite, Label } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { BallController } from '../entities/BallController';
import { BallGroupManager } from '../ball/BallGroupManager';
import { HUDController } from '../../ui/HUDController';
import { BonusKind, bonusKindToHudText } from './BonusKind';
const { ccclass, property } = _decorator;

@ccclass('BonusEffects')
export class BonusEffects extends Component {
    @property({ type: BallController })
    public ball: BallController | null = null;

    @property({ type: BallGroupManager, tooltip: 'Для бонуса +Ball (если не задан — бонус не спавнит шар)' })
    public ballGroup: BallGroupManager | null = null;

    @property({ type: Node, tooltip: 'Нода доски (масштаб по X для long/short)' })
    public paddle: Node | null = null;

    @property({ type: Node, tooltip: 'Визуал липкости на доске (например, child Sticky с UIOpacity)' })
    public stickyVisualNode: Node | null = null;

    @property({ type: HUDController, tooltip: 'Текущий бонус (один активный по правилам)' })
    public hud: HUDController | null = null;

    @property({ tooltip: 'Множитель скорости к базе уровня для SpeedUp' })
    public speedUpMul: number = 1.15;

    @property({ tooltip: 'Множитель скорости к базе уровня для SlowDown' })
    public slowDownMul: number = 0.85;

    @property({ tooltip: 'Множитель scale.x доски для Long' })
    public longPaddleMul: number = 1.2;

    @property({ tooltip: 'Множитель scale.x доски для Short' })
    public shortPaddleMul: number = 0.8;

    @property({ tooltip: 'Длительность fade-in/fade-out для Sticky-визуала (сек)' })
    public stickyVisualFadeSec: number = 0.2;

    @property({ tooltip: 'Как часто обновлять текст бонуса в HUD (мс). 0 = каждый кадр.' })
    public hudRefreshIntervalMs: number = 120;

    @property({
        tooltip:
            'Нижняя граница |scale.x| после бонуса long/short. Должна быть меньше «Максимальный»; если равны — clamp отключается (только множитель).',
    })
    public paddleScaleMin: number = 0.55;

    @property({
        tooltip:
            'Верхняя граница |scale.x|. Если в сцене доска уже крупная (например 2), поставьте max ≥ база×longPaddleMul, иначе long будет «ужимать» до max.',
    })
    public paddleScaleMax: number = 1.9;

    private _paddleBaseScaleX: number = 1;
    private _paddleBaseCaptured: boolean = false;

    private _currentKind: BonusKind | null = null;
    private _showFireballUntilEnd: boolean = false;
    /** Не даём refreshHud затереть короткое сообщение (+Шар) */
    private _transientHudUntil: number = 0;
    private _nextHudRefreshAtMs: number = 0;

    onLoad() {
        EventManager.on(GameEvents.BONUS_PICKED, this.onBonusPicked, this);
        EventManager.on(GameEvents.BONUS_FIREBALL_ENDED, this.onFireballEnded, this);
        EventManager.on(GameEvents.BONUS_STICKY_RELEASED, this.onStickyReleased, this);
        EventManager.on(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
        EventManager.on(GameEvents.BALL_FELL, this.onBallFell, this);
    }

    start() {
        if (this.paddle && !this._paddleBaseCaptured) {
            this._paddleBaseScaleX = Math.max(0.01, Math.abs(this.paddle.scale.x));
            this._paddleBaseCaptured = true;
        }
        if (!this.stickyVisualNode) {
            this.stickyVisualNode = this.tryFindStickyVisualNode();
        }
        this.setStickyVisualActive(false, true);
    }

    /** Тот же приоритет, что у GameStateMachine: primary из BallGroupManager. */
    private getTargetBall(): BallController | null {
        if (this.ballGroup?.primaryBall) return this.ballGroup.primaryBall;
        const scene = this.node.scene;
        const bgm = scene?.getComponentInChildren(BallGroupManager);
        if (bgm?.primaryBall) return bgm.primaryBall;
        return this.ball;
    }

    update(_dt: number) {
        this.tickTimedBonuses();
    }

    onDestroy() {
        EventManager.off(GameEvents.BONUS_PICKED, this.onBonusPicked, this);
        EventManager.off(GameEvents.BONUS_FIREBALL_ENDED, this.onFireballEnded, this);
        EventManager.off(GameEvents.BONUS_STICKY_RELEASED, this.onStickyReleased, this);
        EventManager.off(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
        EventManager.off(GameEvents.BALL_FELL, this.onBallFell, this);
    }

    private onStickyReleased() {
        if (this._currentKind === BonusKind.StickyPaddle) {
            this._currentKind = null;
        }
        this.setStickyVisualActive(false, true);
        this.refreshHud();
    }

    private onLevelLoaded() {
        this.clearAllBonuses();
        this.ballGroup?.clearExtras();
    }

    /**
     * Требование: если любой шар упал за границы — текущий активный бонус нужно убрать,
     * а чтобы эффекты не "липли" на новом primary после замен.
     */
    private onBallFell() {
        this.clearAllBonuses();
    }

    private onFireballEnded() {
        this._showFireballUntilEnd = false;
        if (this._currentKind === BonusKind.Fireball) {
            this._currentKind = null;
        }
        this.refreshHud();
    }

    private onBonusPicked(payload?: { kind?: BonusKind }) {
        const kind = payload?.kind;
        if (kind === undefined || kind === null) return;

        // Для одинакового бонуса AddBall: если уже 2 шара на сцене — бонус игнорируем полностью.
        if (kind === BonusKind.AddBall && this.ballGroup?.getAliveBallCount() >= 2) {
            return;
        }

        this.clearAllBonuses();
        this.ballGroup?.consolidateFlyingBallsToSingleMostCatchable();
        this._currentKind = kind;

        switch (kind) {
            case BonusKind.SpeedUp:
                this.applySpeedTimed(this.speedUpMul);
                break;
            case BonusKind.SlowDown:
                this.applySpeedTimed(this.slowDownMul);
                break;
            case BonusKind.LongPaddle:
                this.applyPaddleTimed(this.longPaddleMul);
                break;
            case BonusKind.ShortPaddle:
                this.applyPaddleTimed(this.shortPaddleMul);
                break;
            case BonusKind.Fireball:
                this.getTargetBall()?.setFireballActive(true);
                this._showFireballUntilEnd = true;
                break;
            case BonusKind.StickyPaddle:
                this.getTargetBall()?.setStickyPaddleArmed(true);
                // Нужно "сразу поменялось", поэтому без fade.
                this.setStickyVisualActive(true, true);
                break;
            case BonusKind.AddBall:
                this.ballGroup?.spawnExtraBall();
                this._currentKind = null;
                this._transientHudUntil = Date.now() + 1200;
                this.hud?.setBonusText('+Шар');
                return;
            default:
                break;
        }

        this.refreshHud();
    }

    private clearAllBonuses() {
        this._showFireballUntilEnd = false;

        // Сбрасываем эффекты для всех шаров, т.к. primary может быть заменён во время падения.
        const scene = this.node.scene;
        const balls = scene ? scene.getComponentsInChildren(BallController) : [];
        for (const b of balls) {
            if (!b?.node?.isValid) continue;
            b.clearBonusCombatState();
            b.applyLevelBaseSpeed(b.getLevelBaseSpeed());
        }

        this.setStickyVisualActive(false, true);
        this.resetPaddleToBase();
        this._currentKind = null;
        this.hud?.setBonusText('');
    }

    private ensureStickyOpacityComp(): UIOpacity | null {
        const n = this.stickyVisualNode;
        if (!n || !n.isValid) return null;
        // UIOpacity рисуется только на UI-нодах (с UITransform)
        if (!n.getComponent(UITransform)) n.addComponent(UITransform);
        let op = n.getComponent(UIOpacity);
        if (!op) op = n.addComponent(UIOpacity);
        return op;
    }

    private tryFindStickyVisualNode(): Node | null {
        const root = this.paddle ?? this.node;
        if (!root || !root.isValid) return null;

        // Ищем в поддереве доски: нода "Sticky" или любая нода с Sprite/Label + UIOpacity.
        const maxDepth = 6;
        const stack: Array<{ n: Node; d: number }> = [{ n: root, d: 0 }];
        while (stack.length > 0) {
            const { n, d } = stack.pop()!;
            if (!n || !n.isValid) continue;
            if (d > maxDepth) continue;

            const nameHit = n.name?.toLowerCase?.().includes('sticky');
            const hasOpacity = !!n.getComponent(UIOpacity);
            const hasVisual = !!n.getComponent(Sprite) || !!n.getComponent(Label);

            if (nameHit && hasOpacity) return n;
            if (hasOpacity && hasVisual && nameHit) return n;

            for (const ch of n.children) {
                stack.push({ n: ch, d: d + 1 });
            }
        }

        // Фолбэк: точное имя child
        const byName = root.getChildByName?.('Sticky') ?? null;
        if (byName && byName.isValid) return byName;

        return null;
    }

    private setStickyVisualActive(active: boolean, instant: boolean = false) {
        const n = this.stickyVisualNode;
        const op = this.ensureStickyOpacityComp();
        if (!n || !op) return;

        tween(op).stop();
        const dur = instant ? 0 : Math.max(0, this.stickyVisualFadeSec);

        // Доп. надёжность: иногда UIOpacity не влияет на материал/renderer, поэтому подкручиваем alpha у Sprite/Label.
        const setAlphaRec = (node: Node) => {
            const sp = node.getComponent(Sprite);
            if (sp) {
                const c = sp.color.clone();
                c.a = active ? 255 : 0;
                sp.color = c;
            }
            const lb = node.getComponent(Label);
            if (lb) {
                const c = lb.color.clone();
                c.a = active ? 255 : 0;
                lb.color = c;
            }
            for (const ch of node.children) setAlphaRec(ch);
        };

        if (active) {
            n.active = true;
            // На всякий случай выставляем сразу, чтобы не зависеть от tween-тайминга.
            op.opacity = 255;
            setAlphaRec(n);
            if (dur <= 0) {
                return;
            }
            tween(op).to(dur, { opacity: 255 }).start();
        } else {
            if (dur <= 0) {
                op.opacity = 0;
                setAlphaRec(n);
                n.active = false;
                return;
            }
            setAlphaRec(n);
            tween(op)
                .to(dur, { opacity: 0 })
                .call(() => {
                    if (n.isValid) n.active = false;
                })
                .start();
        }
    }

    private tickTimedBonuses() {
        // Долгие бонусы (speed/long/short) живут до следующего подобранного бонуса.
        // Тайминг остаётся только у бонусов с особыми условиями (fireball/sticky).
        const interval = Math.max(0, Math.floor(this.hudRefreshIntervalMs));
        if (interval <= 0) {
            this.refreshHud();
            return;
        }
        const now = Date.now();
        if (now < this._nextHudRefreshAtMs) return;
        this._nextHudRefreshAtMs = now + interval;
        this.refreshHud();
    }

    private refreshHud() {
        if (!this.hud) return;

        if (Date.now() < this._transientHudUntil) {
            return;
        }

        if (this._showFireballUntilEnd && this.getTargetBall()?.isFireballActive()) {
            this.hud.setBonusText(`${bonusKindToHudText(BonusKind.Fireball)} (активен)`);
            return;
        }

        if (this._currentKind === null) {
            this.hud.setBonusText('');
            return;
        }

        const name = bonusKindToHudText(this._currentKind);

        if (this._currentKind === BonusKind.StickyPaddle) {
            this.hud.setBonusText(`${name} — отпусти палец`);
            return;
        }

        this.hud.setBonusText(name);
    }

    private applySpeedTimed(mul: number) {
        const b = this.getTargetBall();
        if (!b) return;
        const m = Math.max(0.25, mul);
        const base = b.getLevelBaseSpeed();
        b.setBaseSpeed(base * m, true);
    }

    private applyLevelBaseSpeedOnly() {
        const b = this.getTargetBall();
        if (!b) return;
        b.setBaseSpeed(b.getLevelBaseSpeed(), true);
    }

    private paddleScaleClampRange(): { lo: number; hi: number; useClamp: boolean } {
        let lo = Math.max(0.01, this.paddleScaleMin);
        let hi = Math.max(0.01, this.paddleScaleMax);
        if (lo > hi) {
            const t = lo;
            lo = hi;
            hi = t;
        }
        const useClamp = hi - lo > 1e-3;
        return { lo, hi, useClamp };
    }

    private applyPaddleTimed(mul: number) {
        if (!this.paddle) return;
        const s = this.paddle.scale;
        const raw = this._paddleBaseScaleX * mul;
        const { lo, hi, useClamp } = this.paddleScaleClampRange();
        // Важно: для бонуса "Short" доска НЕ должна увеличиваться из-за нижней границы (min).
        // Поэтому при mul < 1 применяем только верхний clamp.
        // Для "Long" — нормальный clamp по lo/hi.
        let next = raw;
        if (useClamp) {
            if (mul < 1) {
                next = Math.min(hi, raw);
            } else {
                next = Math.max(lo, Math.min(hi, raw));
            }
        }
        this.paddle.setScale(s.x < 0 ? -next : next, s.y, s.z);
    }

    private resetPaddleToBase() {
        if (!this.paddle) return;
        const s = this.paddle.scale;
        this.paddle.setScale(this._paddleBaseScaleX * (s.x < 0 ? -1 : 1), s.y, s.z);
    }
}
