import { _decorator, Color, Component, Label, Node, Rect, Sprite, UITransform, Vec2, Vec3, view } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import type { BallGroupManager } from '../ball/BallGroupManager';
import { GridManager } from '../grid/GridManager';
import { Block } from '../grid/Block';
import { PaddleController } from './PaddleController';
const { ccclass, property } = _decorator;

@ccclass('BallController')
export class BallController extends Component {
    @property({
        type: Node,
        tooltip:
            'Контейнер игрового поля (Canvas/Border и т.п.). На префабе доп. шара можно не задавать — при спавне через BallGroupManager копируется с основного шара.',
    })
    public playAreaRoot: Node | null = null;

    @property({
        type: Node,
        tooltip:
            'Нода доски (лучше та же, где Sprite+UITransform; пустой контейнер тоже поддержан). На префабе доп. шара можно не задавать — копируется с основного при спавне.',
    })
    public paddle: Node | null = null;

    @property({ tooltip: 'Локальный offset от центра платформы, когда шар "на платформе"' })
    public onPaddleOffset: Vec3 = new Vec3(0, 40, 0);

    @property({ tooltip: 'Если true — шар при attach всегда центрируется по доске и касается её верхней границы нижней гранью' })
    public snapToPaddleTop: boolean = true;

    @property({ tooltip: 'Базовая скорость шара (юниты/сек). Применяется при запуске и может рескейлить скорость в полёте.' })
    public baseSpeed: number = 900;

    /** Задаётся BallGroupManager при мультишаре */
    public ballGroup: BallGroupManager | null = null;

    private _attachedToPaddle: boolean = false;
    private _velocity: Vec2 = new Vec2(0, 0);
    private _gridRoot: Node | null = null;
    private _playing: boolean = false;
    private _prevWorldPos: Vec3 = new Vec3(0, 0, 0);
    private _paddleLock: boolean = false;
    private _blockLock: boolean = false;
    private _blockLockRect: Rect = new Rect();
    private _lastSpeedApplied: number = 900;

    /** База уровня (без бонусов скорости); синхронизируется из LevelData */
    private _levelBaseSpeed: number = 900;

    private _fireballActive: boolean = false;
    /** Хотя бы один разрушаемый блок снесён текущим огненным шаром (для снятия эффекта у границы поля). */
    private _fireballBrokeBreakable: boolean = false;
    private _ballTintBackup: { sprites: [Sprite, Color][]; labels: [Label, Color][] } | null = null;
    private _stickyPaddleArmed: boolean = false;
    private _stickyAwaitTouchEnd: boolean = false;
    private _stickyAttachedFromPlaying: boolean = false;

    onLoad() {
        if (!this._velocity) {
            this._velocity = new Vec2(0, 0);
        }
        const scene = this.node.scene;
        const gm = scene ? scene.getComponentInChildren(GridManager) : null;
        this._gridRoot = gm?.gridRoot ?? null;

        this._levelBaseSpeed = Math.max(1, this.baseSpeed);
        EventManager.on(GameEvents.INPUT_TOUCH_END, this.onTouchEndInput, this);
        EventManager.on(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouchStickyLaunch, this);
    }

    start() {
        this.ensurePaddleAndPlayArea();
    }

    onDestroy() {
        EventManager.off(GameEvents.INPUT_TOUCH_END, this.onTouchEndInput, this);
        EventManager.off(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouchStickyLaunch, this);
    }

    /** Подхват доски/поля из сцены, если в инспекторе не назначили (или назначили не тот шар). */
    private ensurePaddleAndPlayArea() {
        const scene = this.node.scene;
        if (!scene) return;
        if (!this.paddle) {
            const pc = scene.getComponentInChildren(PaddleController);
            if (pc) this.paddle = pc.node;
        }
        if (!this.playAreaRoot) {
            const gm = scene.getComponentInChildren(GridManager);
            const gr = gm?.gridRoot;
            if (gr?.parent) {
                this.playAreaRoot = gr.parent;
            }
        }
    }

    /** Сетка после смены уровня / кэш null — подхватываем с GridManager. */
    private resolveGridRoot(): Node | null {
        if (this._gridRoot?.isValid) return this._gridRoot;
        const scene = this.node.scene;
        if (!scene) return null;
        const gm = scene.getComponentInChildren(GridManager);
        this._gridRoot = gm?.gridRoot ?? null;
        return this._gridRoot;
    }

    update(dt: number) {
        if (this._attachedToPaddle) {
            this.followPaddle();
            return;
        }
        if (!this._playing) return;

        this.applySpeedIfChanged();
        this.simulate(dt);
    }

    private followPaddle() {
        if (!this.paddle) return;
        if (this.snapToPaddleTop) {
            this.snapBallToPaddleTop();
            return;
        }

        const p = this.paddle.worldPosition;
        this.node.setWorldPosition(new Vec3(p.x + this.onPaddleOffset.x, p.y + this.onPaddleOffset.y, this.node.worldPosition.z));
    }

    public attachToPaddle() {
        this.ensurePaddleAndPlayArea();
        this._attachedToPaddle = true;
        this._playing = false;
        this._velocity.set(0, 0);
        this._paddleLock = false;
        this._blockLock = false;
        this._lastSpeedApplied = this.baseSpeed;
        this._fireballActive = false;
        this._fireballBrokeBreakable = false;
        this.applyFireballVisual(false);
        this._stickyPaddleArmed = false;
        this._stickyAwaitTouchEnd = false;
        this._stickyAttachedFromPlaying = false;
        if (this.snapToPaddleTop) {
            this.snapBallToPaddleTop();
        }
    }

    public detachFromPaddle() {
        this._attachedToPaddle = false;
    }

    public launch() {
        this.ensurePaddleAndPlayArea();
        this.detachFromPaddle();
        this._playing = true;
        this._paddleLock = false;
        this._blockLock = false;
        const dir = new Vec2(0.25, 1);
        dir.normalize();
        this._velocity = new Vec2(dir.x * this.baseSpeed, dir.y * this.baseSpeed);
        this._lastSpeedApplied = this.baseSpeed;
        EventManager.emit(GameEvents.BALL_LAUNCHED, { speed: this.baseSpeed });
    }

    /** Запуск с заданным направлением (нормализуется), для +Ball */
    public launchWithDirection(dir: Vec2) {
        this.ensurePaddleAndPlayArea();
        this.detachFromPaddle();
        this._playing = true;
        this._paddleLock = false;
        this._blockLock = false;
        let d: Vec2;
        if (dir.lengthSqr() > 0.0001) {
            d = dir.clone();
            d.normalize();
        } else {
            d = new Vec2(0.25, 1);
            d.normalize();
        }
        this._velocity = new Vec2(d.x * this.baseSpeed, d.y * this.baseSpeed);
        this._lastSpeedApplied = this.baseSpeed;
        EventManager.emit(GameEvents.BALL_LAUNCHED, { speed: this.baseSpeed });
    }

    public copyBootstrapFrom(other: BallController) {
        this.playAreaRoot = other.playAreaRoot;
        this.paddle = other.paddle;
        this.onPaddleOffset = other.onPaddleOffset.clone();
        this.snapToPaddleTop = other.snapToPaddleTop;
        this.baseSpeed = other.baseSpeed;
        this._levelBaseSpeed = other._levelBaseSpeed;
        this._lastSpeedApplied = this.baseSpeed;
        const scene = this.node.scene;
        const gm = scene ? scene.getComponentInChildren(GridManager) : null;
        this._gridRoot = gm?.gridRoot ?? null;
    }

    public applyLevelBaseSpeed(speed: number) {
        const s = Math.max(1, speed);
        this._levelBaseSpeed = s;
        this.baseSpeed = s;
        this._lastSpeedApplied = s;
        if (this._playing) {
            this.setVelocityMagnitude(s);
        }
    }

    public getLevelBaseSpeed(): number {
        return this._levelBaseSpeed;
    }

    public clearBonusCombatState() {
        this._fireballActive = false;
        this._fireballBrokeBreakable = false;
        this.applyFireballVisual(false);
        this._stickyPaddleArmed = false;
        this._stickyAwaitTouchEnd = false;
        this._stickyAttachedFromPlaying = false;
    }

    public isFlying(): boolean {
        return this._playing && !this._attachedToPaddle;
    }

    public isAttachedToPaddle(): boolean {
        return this._attachedToPaddle;
    }

    /** Скорость в полёте (для выбора «какой шар оставить»). */
    public getFlightVelocity(): Vec2 {
        if (!this._velocity) {
            this._velocity = new Vec2(0, 0);
        }
        return this._velocity.clone();
    }

    /** Мировой AABB доски (если нода доски без UITransform — по дочерним). */
    public getPaddleWorldAabb(): Rect | null {
        this.ensurePaddleAndPlayArea();
        if (!this.paddle) return null;
        this.paddle.updateWorldTransform();
        return this.getWorldRect(this.paddle);
    }

    public setFireballActive(active: boolean) {
        if (active) {
            this._fireballActive = true;
            this._fireballBrokeBreakable = false;
            this.applyFireballVisual(true);
        } else {
            this._fireballActive = false;
            this._fireballBrokeBreakable = false;
            this.applyFireballVisual(false);
        }
    }

    private applyFireballVisual(active: boolean) {
        const fireTint = new Color(255, 52, 28, 255);
        if (active) {
            this._ballTintBackup = { sprites: [], labels: [] };
            const walk = (n: Node) => {
                const sp = n.getComponent(Sprite);
                if (sp) {
                    this._ballTintBackup!.sprites.push([sp, sp.color.clone()]);
                    sp.color = fireTint.clone();
                }
                const lb = n.getComponent(Label);
                if (lb) {
                    this._ballTintBackup!.labels.push([lb, lb.color.clone()]);
                    lb.color = fireTint.clone();
                }
                for (const ch of n.children) walk(ch);
            };
            walk(this.node);
            return;
        }
        if (!this._ballTintBackup) return;
        for (const [sp, c] of this._ballTintBackup.sprites) {
            if (sp?.isValid) sp.color = c;
        }
        for (const [lb, c] of this._ballTintBackup.labels) {
            if (lb?.isValid) lb.color = c;
        }
        this._ballTintBackup = null;
    }

    public isFireballActive(): boolean {
        return this._fireballActive;
    }

    public setStickyPaddleArmed(armed: boolean) {
        this._stickyPaddleArmed = armed;
    }

    public onLost() {
        const wasFlying = this._playing && !this._attachedToPaddle;
        // Звук/эффекты: физическое падение шара за границы.
        EventManager.emit(GameEvents.BALL_FELL, {});
        this._playing = false;
        if (this.ballGroup) {
            this.ballGroup.onBallLost(this, wasFlying);
        } else {
            EventManager.emit(GameEvents.BALL_LOST);
        }
    }

    public setBaseSpeed(speed: number, rescaleIfPlaying: boolean = true) {
        const s = Math.max(0, speed);
        this.baseSpeed = s;
        if (rescaleIfPlaying && this._playing) {
            this.setVelocityMagnitude(s);
        }
        this._lastSpeedApplied = s;
    }

    private applySpeedIfChanged() {
        const s = Math.max(0, this.baseSpeed);
        if (!this._playing) {
            this._lastSpeedApplied = s;
            return;
        }
        if (Math.abs(s - this._lastSpeedApplied) < 0.001) {
            return;
        }
        this.setVelocityMagnitude(s);
        this._lastSpeedApplied = s;
    }

    private setVelocityMagnitude(speed: number) {
        const s = Math.max(0, speed);
        const v = this._velocity;
        if (!v || v.lengthSqr() <= 0.00001) return;
        const dir = v.clone();
        dir.normalize();
        this._velocity = new Vec2(dir.x * s, dir.y * s);
    }

    private integrate(dt: number) {
        this._prevWorldPos = this.node.worldPosition.clone();
        const p = this.node.worldPosition;
        this.node.setWorldPosition(new Vec3(
            p.x + this._velocity.x * dt,
            p.y + this._velocity.y * dt,
            p.z
        ));
    }

    private simulate(dt: number) {
        this.paddle?.updateWorldTransform();
        const speed = Math.max(0, this._velocity.length());
        const r = this.getRadius();
        const stepDist = Math.max(1.5, r * 0.35);
        const steps = Math.max(1, Math.min(24, Math.ceil((speed * dt) / stepDist)));
        const subDt = dt / steps;

        for (let i = 0; i < steps; i++) {
            if (!this._playing) return;
            this.integrate(subDt);

            // Огненный шар: не более одного разрушаемого блока за подшаг — иначе за один кадр сносится
            // весь пересекаемый столбец/кластер, мгновенно триггерится победа уровня и кажется «переход».
            if (this._fireballActive) {
                this.fireballBreakOneBrick();
            }

            if (!this._playing) return;
            this.handleBounds();
            if (!this._playing) return;
            this.handlePaddleCollision();
            if (!this._playing) return;

            if (!this._fireballActive) {
                const hitBlock = this.handleBlocksCollision();
                if (hitBlock) {
                    return;
                }
            }
        }
    }

    private onTouchEndInput() {
        this.tryLaunchFromStickyPaddle();
    }

    private onFirstTouchStickyLaunch() {
        this.tryLaunchFromStickyPaddle();
    }

    /** Липкая доска: отпускание ИЛИ новое касание — шар уходит в полёт (в вебе не всегда приходит touch-end). */
    private tryLaunchFromStickyPaddle() {
        if (!this._stickyAwaitTouchEnd || !this._attachedToPaddle || !this._stickyAttachedFromPlaying) return;
        this._stickyAwaitTouchEnd = false;
        this._stickyAttachedFromPlaying = false;
        this.launch();
        EventManager.emit(GameEvents.BONUS_STICKY_RELEASED, {});
    }

    /**
     * Мировая позиция для спавна доп. шара: над центром доски (не внутри коллайдера доски).
     * @param ballRadius радиус спавнящегося шара (его UITransform)
     */
    public computeSpawnWorldForExtraBall(ballRadius: number): Vec3 {
        this.ensurePaddleAndPlayArea();
        const z = this.node.worldPosition.z;
        if (!this.paddle) {
            const p = this.node.worldPosition;
            return new Vec3(p.x, p.y + ballRadius * 2 + 20, z);
        }
        this.paddle.updateWorldTransform();
        const rect = this.getWorldRect(this.paddle);
        if (!rect) {
            const p = this.paddle.worldPosition;
            return new Vec3(p.x, p.y + ballRadius + 60, z);
        }
        const cx = rect.x + rect.width * 0.5;
        const y = rect.yMax + ballRadius + 10;
        return new Vec3(cx, y, z);
    }

    private endFireballAfterSolidBounce() {
        if (!this._fireballActive) return;
        this._fireballActive = false;
        this._fireballBrokeBreakable = false;
        this.applyFireballVisual(false);
        EventManager.emit(GameEvents.BONUS_FIREBALL_ENDED, {});
    }

    /** Огонь снимается у границы игровой области только если уже был пробой хотя бы одного разрушаемого блока. */
    private tryEndFireballOnPlayAreaEdge() {
        if (!this._fireballActive || !this._fireballBrokeBreakable) return;
        this.endFireballAfterSolidBounce();
    }

    private handleBounds() {
        const r = this.getRadius();
        const pWorld = this.node.worldPosition;

        const area = this.getPlayAreaUI();
        if (area) {
            const ui = area.ui;
            const size = ui.contentSize;
            const ax = ui.anchorPoint.x;
            const ay = ui.anchorPoint.y;

            const pLocal3 = ui.convertToNodeSpaceAR(pWorld);
            let x = pLocal3.x;
            let y = pLocal3.y;

            const minX = -size.width * ax + r;
            const maxX = size.width * (1 - ax) - r;
            const minY = -size.height * ay;
            const maxY = size.height * (1 - ay) - r;

            let solidBounce = false;

            if (x <= minX) {
                x = minX;
                this._velocity.x = Math.abs(this._velocity.x);
                solidBounce = true;
            } else if (x >= maxX) {
                x = maxX;
                this._velocity.x = -Math.abs(this._velocity.x);
                solidBounce = true;
            }

            if (y >= maxY) {
                y = maxY;
                this._velocity.y = -Math.abs(this._velocity.y);
                solidBounce = true;
            }

            if (y + r < minY) {
                this.onLost();
                return;
            }

            if (solidBounce) {
                this.tryEndFireballOnPlayAreaEdge();
                EventManager.emit(GameEvents.BALL_BOUNCED, { source: 'wall' });
            }

            if (x !== pLocal3.x || y !== pLocal3.y) {
                const w = ui.convertToWorldSpaceAR(new Vec3(x, y, 0));
                this.node.setWorldPosition(new Vec3(w.x, w.y, pWorld.z));
            }
            return;
        }

        const vsize = view.getVisibleSize();
        const halfW = Math.max(1, vsize.width) * 0.5;
        const halfH = Math.max(1, vsize.height) * 0.5;

        let x = pWorld.x;
        let y = pWorld.y;
        let solidBounce = false;

        if (x - r <= -halfW) {
            x = -halfW + r;
            this._velocity.x = Math.abs(this._velocity.x);
            solidBounce = true;
        } else if (x + r >= halfW) {
            x = halfW - r;
            this._velocity.x = -Math.abs(this._velocity.x);
            solidBounce = true;
        }

        if (y + r >= halfH) {
            y = halfH - r;
            this._velocity.y = -Math.abs(this._velocity.y);
            solidBounce = true;
        }

        if (y + r < -halfH) {
            this.onLost();
            return;
        }

        if (solidBounce) {
            this.tryEndFireballOnPlayAreaEdge();
            EventManager.emit(GameEvents.BALL_BOUNCED, { source: 'wall' });
        }

        if (x !== pWorld.x || y !== pWorld.y) {
            this.node.setWorldPosition(new Vec3(x, y, pWorld.z));
        }
    }

    private getPlayAreaUI(): { root: Node; ui: UITransform } | null {
        const candidates: (Node | null | undefined)[] = [
            this.playAreaRoot,
            this.node.parent,
            this.node.scene?.getChildByName('Canvas'),
        ];

        for (const n of candidates) {
            if (!n) continue;
            const ui = n.getComponent(UITransform);
            if (!ui) continue;
            if (ui.contentSize.width <= 1 || ui.contentSize.height <= 1) continue;
            return { root: n, ui };
        }
        return null;
    }

    private snapBallToPaddleTop() {
        if (!this.paddle) return;

        const paddleRect = this.getWorldRect(this.paddle);
        if (!paddleRect) {
            // Контейнер доски без UITransform — ставим шар от мира-якоря ноды + offset
            const p = this.paddle.worldPosition;
            const z = this.node.worldPosition.z;
            this.node.setWorldPosition(new Vec3(p.x + this.onPaddleOffset.x, p.y + this.onPaddleOffset.y, z));
            return;
        }

        const r = this.getRadius();
        const centerX = paddleRect.x + paddleRect.width * 0.5;
        const y = paddleRect.yMax + r;
        const z = this.node.worldPosition.z;
        this.node.setWorldPosition(new Vec3(centerX, y, z));
    }

    private handlePaddleCollision() {
        if (!this.paddle) return;

        this.paddle.updateWorldTransform();
        this.node.updateWorldTransform();

        const paddleRect = this.getWorldRect(this.paddle);
        if (!paddleRect) return;
        const r = this.getRadius();

        const curr = this.node.worldPosition;
        const currBottom = curr.y - r;

        // Не летим вниз: пока явно выше доски — не проверяем контакт (после отскока)
        if (this._velocity.y >= 0) {
            if (currBottom > paddleRect.yMax + r * 0.25) {
                this._paddleLock = false;
                return;
            }
        }

        if (this._paddleLock) {
            if (currBottom > paddleRect.yMax + r * 0.35) {
                this._paddleLock = false;
            } else {
                return;
            }
        }

        const prev = this._prevWorldPos;

        const prevBottom = prev.y - r;

        const withinX = curr.x >= (paddleRect.xMin - r) && curr.x <= (paddleRect.xMax + r);
        const touchesTop = (prevBottom >= paddleRect.yMax) && (currBottom <= paddleRect.yMax);
        // Проскок за один подшаг: пересекли верхнюю грань доски сверху вниз
        const sweptThroughTop =
            this._velocity.y < 0 &&
            withinX &&
            prevBottom >= paddleRect.yMax - Math.max(8, r * 0.5) &&
            currBottom <= paddleRect.yMax + r * 0.5;

        const hit = this.circleRectHit(paddleRect);
        if (!withinX && !hit.hit && !sweptThroughTop) return;
        if (!touchesTop && !hit.hit && !sweptThroughTop) return;

        if (this._stickyPaddleArmed) {
            this.attachStickyFromBonusHit(paddleRect, r);
            return;
        }

        const paddleCenterX = paddleRect.x + paddleRect.width * 0.5;
        const contactX = curr.x;
        const t = (contactX - paddleCenterX) / Math.max(1, paddleRect.width * 0.5);
        const clamped = Math.max(-1, Math.min(1, t));

        const speed = Math.max(50, this._velocity.length());
        const dir = new Vec2(clamped, 1);
        dir.normalize();
        this._velocity = new Vec2(dir.x * speed, dir.y * speed);

        const p = this.node.worldPosition;
        this.node.setWorldPosition(new Vec3(p.x, paddleRect.yMax + r, p.z));
        this._prevWorldPos = this.node.worldPosition.clone();
        this._paddleLock = true;

        EventManager.emit(GameEvents.BALL_BOUNCED, { source: 'paddle' });
    }

    private attachStickyFromBonusHit(paddleRect: Rect, r: number) {
        this._stickyPaddleArmed = false;
        this._attachedToPaddle = true;
        this._playing = false;
        this._velocity.set(0, 0);
        this._paddleLock = true;
        this._stickyAwaitTouchEnd = true;
        this._stickyAttachedFromPlaying = true;
        this._blockLock = false;

        const p = this.node.worldPosition;
        this.node.setWorldPosition(new Vec3(p.x, paddleRect.yMax + r, p.z));
        this._prevWorldPos = this.node.worldPosition.clone();
    }

    private fireballBreakOneBrick(): boolean {
        const root = this.resolveGridRoot();
        if (!root) return false;

        const pick = this.findClosestOverlappingBlockAlongMotion(root);
        if (!pick) return false;

        const { block, rect } = pick;
        const r = this.getRadius();
        const curr = this.node.worldPosition;

        if (!block.breakable) {
            // В режиме огня не отражаем от «камня» — только выталкиваем вдоль траектории (без смены скорости).
            this.nudgeAlongVelocityAfterBreak(rect, r, curr);
            this._blockLockRect = rect.clone();
            this._blockLock = true;
            EventManager.emit(GameEvents.BALL_BOUNCED, { source: 'stone' });
            return false;
        }

        block.breakBlock();
        this._fireballBrokeBreakable = true;
        this._blockLock = false;
        this._prevWorldPos = this.node.worldPosition.clone();
        return true;
    }

    private findClosestOverlappingBlockAlongMotion(root: Node): { block: Block; rect: Rect } | null {
        const curr = this.node.worldPosition;
        const prev = this._prevWorldPos;
        const vx = curr.x - prev.x;
        const vy = curr.y - prev.y;
        const len = Math.sqrt(vx * vx + vy * vy) || 1;
        const ux = vx / len;
        const uy = vy / len;

        let best: { block: Block; rect: Rect } | null = null;
        let bestT = Infinity;

        for (const child of root.children) {
            const block = child.getComponent(Block);
            if (!block) continue;
            const rect = this.getWorldRect(child);
            if (!rect) continue;
            if (!this.circleRectHit(rect).hit) continue;

            const closestX = Math.max(rect.xMin, Math.min(curr.x, rect.xMax));
            const closestY = Math.max(rect.yMin, Math.min(curr.y, rect.yMax));
            const t = (closestX - prev.x) * ux + (closestY - prev.y) * uy;
            if (t < bestT) {
                bestT = t;
                best = { block, rect };
            }
        }
        return best;
    }

    private nudgeAlongVelocityAfterBreak(rect: Rect, r: number, curr: Vec3) {
        const closestX = Math.max(rect.xMin, Math.min(curr.x, rect.xMax));
        const closestY = Math.max(rect.yMin, Math.min(curr.y, rect.yMax));
        const nn = new Vec2(this._velocity.x, this._velocity.y);
        if (nn.lengthSqr() < 0.0001) {
            nn.set(0, 1);
        }
        nn.normalize();
        const push = r + 2;
        this.node.setWorldPosition(new Vec3(closestX + nn.x * push, closestY + nn.y * push, curr.z));
        this._prevWorldPos = this.node.worldPosition.clone();
    }

    private applyBlockReflection(rect: Rect, r: number, curr: Vec3) {
        const closestX = Math.max(rect.xMin, Math.min(curr.x, rect.xMax));
        const closestY = Math.max(rect.yMin, Math.min(curr.y, rect.yMax));
        let nx = curr.x - closestX;
        let ny = curr.y - closestY;
        const n = new Vec2(nx, ny);
        if (n.lengthSqr() <= 0.00001) {
            const prev = this._prevWorldPos;
            const vx = curr.x - prev.x;
            const vy = curr.y - prev.y;
            if (Math.abs(vx) > Math.abs(vy)) {
                n.set(vx > 0 ? 1 : -1, 0);
            } else {
                n.set(0, vy > 0 ? 1 : -1);
            }
        }
        this.reflectByNormal(n);
        const nn = n.clone().normalize();
        const epsilon = 0.75;
        this.node.setWorldPosition(new Vec3(
            closestX + nn.x * (r + epsilon),
            closestY + nn.y * (r + epsilon),
            curr.z
        ));
        this._prevWorldPos = this.node.worldPosition.clone();
    }

    private handleBlocksCollision(): boolean {
        const root = this.resolveGridRoot();
        if (!root) return false;

        if (this._blockLock) {
            const c = this.node.worldPosition;
            const r = this.getRadius();
            const inside =
                (c.x >= this._blockLockRect.xMin - r) &&
                (c.x <= this._blockLockRect.xMax + r) &&
                (c.y >= this._blockLockRect.yMin - r) &&
                (c.y <= this._blockLockRect.yMax + r);
            if (inside) {
                return false;
            }
            this._blockLock = false;
        }

        for (const child of root.children) {
            const block = child.getComponent(Block);
            if (!block) continue;

            const rect = this.getWorldRect(child);
            if (!rect) continue;

            const hit = this.circleRectHit(rect);
            if (!hit.hit) continue;

            const r = this.getRadius();
            const curr = this.node.worldPosition;

            const closestX = Math.max(rect.xMin, Math.min(curr.x, rect.xMax));
            const closestY = Math.max(rect.yMin, Math.min(curr.y, rect.yMax));
            const nx = curr.x - closestX;
            const ny = curr.y - closestY;

            const n = new Vec2(nx, ny);
            if (n.lengthSqr() <= 0.00001) {
                const prev = this._prevWorldPos;
                const vx = curr.x - prev.x;
                const vy = curr.y - prev.y;
                if (Math.abs(vx) > Math.abs(vy)) {
                    n.set(vx > 0 ? 1 : -1, 0);
                } else {
                    n.set(0, vy > 0 ? 1 : -1);
                }
            }

            this.reflectByNormal(n);

            const nn = n.clone().normalize();
            const epsilon = 0.75;
            const outX = closestX + nn.x * (r + epsilon);
            const outY = closestY + nn.y * (r + epsilon);
            this.node.setWorldPosition(new Vec3(outX, outY, curr.z));
            this._prevWorldPos = this.node.worldPosition.clone();

            // Для каменных (неразрушаемых) блоков игра воспринимает столкновение как отталкивание.
            if (!block.breakable) {
                EventManager.emit(GameEvents.BALL_BOUNCED, { source: 'stone' });
            }
            block.breakBlock();

            this._blockLockRect = rect.clone();
            this._blockLock = true;
            return true;
        }
        return false;
    }

    private reflectByNormal(n: Vec2) {
        const normal = n.clone();
        if (normal.lengthSqr() <= 0.00001) return;
        normal.normalize();

        const v = this._velocity;
        const dot = v.x * normal.x + v.y * normal.y;
        this._velocity = new Vec2(
            v.x - 2 * dot * normal.x,
            v.y - 2 * dot * normal.y
        );
    }

    /** Радиус для столкновений / спавна (публично для BallGroupManager). */
    public getHitRadius(): number {
        return this.getRadius();
    }

    private getRadius(): number {
        const ui = this.node.getComponent(UITransform);
        if (!ui) return 10;
        return Math.max(2, (ui.contentSize.width * Math.abs(this.node.scale.x)) * 0.5);
    }

    /**
     * AABB в мире: сначала на самой ноде, затем в потомках (часто доска — контейнер, а UITransform на дочернем Sprite).
     */
    private getWorldRect(n: Node): Rect | null {
        const ui = n.getComponent(UITransform);
        if (ui) return ui.getBoundingBoxToWorld();
        const deep = this.findFirstUiTransformInSubtree(n, 0, 6);
        return deep ? deep.getBoundingBoxToWorld() : null;
    }

    private findFirstUiTransformInSubtree(n: Node, depth: number, maxDepth: number): UITransform | null {
        if (depth > maxDepth) return null;
        for (const ch of n.children) {
            const u = ch.getComponent(UITransform);
            if (u) return u;
            const inner = this.findFirstUiTransformInSubtree(ch, depth + 1, maxDepth);
            if (inner) return inner;
        }
        return null;
    }

    private circleRectHit(rect: Rect): { hit: boolean; cx: number; cy: number } {
        const c = this.node.worldPosition;
        const cx = c.x;
        const cy = c.y;
        const r = this.getRadius();

        const closestX = Math.max(rect.xMin, Math.min(cx, rect.xMax));
        const closestY = Math.max(rect.yMin, Math.min(cy, rect.yMax));
        const dx = cx - closestX;
        const dy = cy - closestY;
        return { hit: (dx * dx + dy * dy) <= r * r, cx, cy };
    }
}
