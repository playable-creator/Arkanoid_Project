import { _decorator, Component, Node, Rect, UITransform, Vec3 } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import type { BonusKind } from './BonusKind';
const { ccclass } = _decorator;

export type FallingBonusSetup = {
    kind: BonusKind;
    paddle: Node | null;
    playAreaRoot: Node | null;
    fallSpeed: number;
};

@ccclass('FallingBonus')
export class FallingBonus extends Component {
    private _kind: BonusKind = 0;
    private _paddle: Node | null = null;
    private _playAreaRoot: Node | null = null;
    private _playAreaUi: UITransform | null = null;
    private _fallSpeed: number = 320;

    public setup(opts: FallingBonusSetup) {
        this._kind = opts.kind;
        this._paddle = opts.paddle;
        this._playAreaRoot = opts.playAreaRoot;
        this._fallSpeed = Math.max(50, opts.fallSpeed);
        if (this._playAreaRoot) {
            this._playAreaUi = this._playAreaRoot.getComponent(UITransform);
        }
    }

    update(dt: number) {
        const p = this.node.worldPosition;
        this.node.setWorldPosition(new Vec3(p.x, p.y - this._fallSpeed * dt, p.z));

        if (this.tryCatchPaddle()) {
            return;
        }

        if (this.isBelowPlayArea()) {
            EventManager.emit(GameEvents.BONUS_EXPIRED, { kind: this._kind });
            this.node.destroy();
        }
    }

    private tryCatchPaddle(): boolean {
        const paddle = this._paddle;
        if (!paddle || !paddle.activeInHierarchy) return false;

        paddle.updateWorldTransform();
        this.node.updateWorldTransform();

        const bonusRect = this.getWorldRect(this.node);
        const paddleRect = this.getWorldRect(paddle);
        if (!bonusRect || !paddleRect) return false;

        if (!this.rectsOverlap(bonusRect, paddleRect)) return false;

        EventManager.emit(GameEvents.BONUS_PICKED, { kind: this._kind });
        this.node.destroy();
        return true;
    }

    private isBelowPlayArea(): boolean {
        if (!this._playAreaUi) return false;

        const bonusRect = this.getWorldRect(this.node);
        if (!bonusRect) return false;

        const playRect = this._playAreaUi.getBoundingBoxToWorld();
        // Если нижняя грань бонуса коснулась нижней границы контейнера — считаем, что он "вышел".
        const eps = 0.5;
        return bonusRect.yMin <= playRect.yMin + eps;
    }

    private getWorldRect(n: Node): Rect | null {
        const ui = n.getComponent(UITransform);
        if (ui) return ui.getBoundingBoxToWorld();
        for (const ch of n.children) {
            const u = ch.getComponent(UITransform);
            if (u) return u.getBoundingBoxToWorld();
        }
        return null;
    }

    private rectsOverlap(a: Rect, b: Rect): boolean {
        return !(a.xMax < b.xMin || a.xMin > b.xMax || a.yMax < b.yMin || a.yMin > b.yMax);
    }
}
