import { _decorator, Component, instantiate, Node, Prefab, Vec3 } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { BallController } from '../entities/BallController';
import { BallGroupManager } from '../ball/BallGroupManager';
import { BonusDropEntry } from './BonusDropEntry';
import { BonusKind } from './BonusKind';
import { FallingBonus } from './FallingBonus';
const { ccclass, property } = _decorator;

@ccclass('BonusManager')
export class BonusManager extends Component {
    @property({ type: [BonusDropEntry], tooltip: 'Таблица: префаб + тип бонуса (заполни под свои префабы)' })
    public dropTable: BonusDropEntry[] = [];

    @property({ tooltip: 'Вероятность выпадения при разрушении блока (0..1)' })
    public dropChance: number = 0.22;

    @property({ type: Node, tooltip: 'Родитель для инстансов бонусов (часто тот же слой, что и поле)' })
    public bonusLayer: Node | null = null;

    @property({ type: Node, tooltip: 'Нода доски (как у BallController.paddle)' })
    public paddle: Node | null = null;

    @property({ type: Node, tooltip: 'Границы поля — для сброса бонуса снизу (как playArea у BallController)' })
    public playAreaRoot: Node | null = null;

    @property({ tooltip: 'Скорость падения (юниты/сек)' })
    public fallSpeed: number = 340;

    @property({ tooltip: 'Максимум одновременно падающих бонусов на экране (0 = без ограничений)' })
    public maxSimultaneousFallingBonuses: number = 3;

    @property({ tooltip: 'Разрешить выпадение бонуса "Ускорение"' })
    public enableSpeedUp: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "Замедление"' })
    public enableSlowDown: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "Длинная доска"' })
    public enableLongPaddle: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "Короткая доска"' })
    public enableShortPaddle: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "+Шар"' })
    public enableAddBall: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "Огненный шар"' })
    public enableFireball: boolean = true;
    @property({ tooltip: 'Разрешить выпадение бонуса "Липкая доска"' })
    public enableStickyPaddle: boolean = true;

    onLoad() {
        EventManager.on(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.on(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
    }

    onDestroy() {
        EventManager.off(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.off(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
    }

    private onLevelLoaded() {
        const layer = this.bonusLayer ?? this.node;
        const toDestroy: Node[] = [];
        for (const ch of layer.children) {
            if (ch.getComponent(FallingBonus)) toDestroy.push(ch);
        }
        for (const n of toDestroy) n.destroy();
    }

    private onBrickBroken(payload?: { worldX?: number; worldY?: number; worldZ?: number }) {
        if (payload?.worldX === undefined || payload?.worldY === undefined) return;
        if (this.isAnyFireballActive()) return;
        if (Math.random() > Math.max(0, Math.min(1, this.dropChance))) return;

        const entries = (this.dropTable ?? []).filter((e) => !!e?.prefab && this.isBonusKindEnabled(e.kind));
        if (entries.length === 0) return;

        const layer = this.bonusLayer ?? this.node;
        if (this.maxSimultaneousFallingBonuses > 0) {
            const active = this.countActiveFallingBonuses(layer);
            if (active >= this.maxSimultaneousFallingBonuses) return;
        }

        const pick = entries[Math.floor(Math.random() * entries.length)];
        const prefab = pick.prefab as Prefab;
        const node = instantiate(prefab);
        layer.addChild(node);
        node.setWorldPosition(new Vec3(payload.worldX, payload.worldY, payload.worldZ ?? 0));

        let fb = node.getComponent(FallingBonus);
        if (!fb) {
            fb = node.addComponent(FallingBonus);
        }
        fb.setup({
            kind: pick.kind,
            paddle: this.paddle,
            playAreaRoot: this.playAreaRoot,
            fallSpeed: this.fallSpeed,
        });
    }

    private isAnyFireballActive(): boolean {
        const scene = this.node.scene;
        if (!scene) return false;
        const bgm = scene.getComponentInChildren(BallGroupManager);
        if (bgm?.isAnyFireballActive()) return true;
        const balls = scene.getComponentsInChildren(BallController);
        for (const b of balls) {
            if (b?.node?.isValid && b.isFireballActive()) return true;
        }
        return false;
    }

    private isBonusKindEnabled(kind: BonusKind): boolean {
        switch (kind) {
            case BonusKind.SpeedUp:
                return this.enableSpeedUp;
            case BonusKind.SlowDown:
                return this.enableSlowDown;
            case BonusKind.LongPaddle:
                return this.enableLongPaddle;
            case BonusKind.ShortPaddle:
                return this.enableShortPaddle;
            case BonusKind.AddBall:
                return this.enableAddBall;
            case BonusKind.Fireball:
                return this.enableFireball;
            case BonusKind.StickyPaddle:
                return this.enableStickyPaddle;
            default:
                return true;
        }
    }

    private countActiveFallingBonuses(layer: Node): number {
        let n = 0;
        for (const ch of layer.children) {
            if (!ch || !ch.isValid) continue;
            if (!ch.activeInHierarchy) continue;
            if (ch.getComponent(FallingBonus)) n++;
        }
        return n;
    }
}
