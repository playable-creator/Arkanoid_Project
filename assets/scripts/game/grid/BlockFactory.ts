import { _decorator, Component, instantiate, Node, Prefab, Size, UITransform } from 'cc';
import { ScaleByOrientation } from '../../ScaleByOrientation';
import type { BlockId } from '../level/LevelTypes';
import { Block } from './Block';
const { ccclass, property } = _decorator;

type BlockPrefabEntry = {
    id: BlockId;
    prefab: Prefab | null;
    breakable: boolean;
    score: number;
};

@ccclass('BlockFactory')
export class BlockFactory extends Component {
    @property({ type: Prefab })
    public bluePrefab: Prefab | null = null;
    @property({ type: Prefab })
    public redPrefab: Prefab | null = null;
    @property({ type: Prefab })
    public pinkPrefab: Prefab | null = null;
    @property({ type: Prefab })
    public greenPrefab: Prefab | null = null;
    @property({ type: Prefab })
    public orangePrefab: Prefab | null = null;
    @property({ type: Prefab })
    public yellowPrefab: Prefab | null = null;
    @property({ type: Prefab })
    public stonePrefab: Prefab | null = null;
    @property({ type: Prefab, tooltip: 'Опционально: префаб-референс размера для ячейки empty (не спавнится как блок)' })
    public emptyPrefab: Prefab | null = null;

    public create(blockId: BlockId, parent: Node): Node | null {
        if (blockId === 'empty') return null;
        const cfg = this.getConfig(blockId);
        if (!cfg.prefab) return null;

        const node = instantiate(cfg.prefab);
        node.parent = parent;
        node.getComponent(ScaleByOrientation)?.applyNow();

        let block = node.getComponent(Block);
        if (!block) {
            block = node.addComponent(Block);
        }
        block.init(cfg.id, cfg.breakable, cfg.score);
        return node;
    }

    /**
     * Измеряет "эффективный" размер плитки из префаба с учётом scale ноды.
     * Важно: parent должен быть тем же, что и у реальной сетки (чтобы scale/иерархия совпали).
     */
    public measurePrefabSize(blockId: BlockId, parent: Node | null): Size | null {
        const cfg = this.getConfig(blockId);
        if (!cfg.prefab) return null;

        const node = instantiate(cfg.prefab);
        node.parent = parent;
        node.active = true;
        node.getComponent(ScaleByOrientation)?.applyNow();
        node.updateWorldTransform();

        const ui = node.getComponent(UITransform);
        if (!ui) {
            node.destroy();
            return null;
        }

        const w = ui.contentSize.width * Math.abs(node.scale.x);
        const h = ui.contentSize.height * Math.abs(node.scale.y);
        node.destroy();

        return new Size(Math.max(1, w), Math.max(1, h));
    }

    private getConfig(blockId: BlockId): BlockPrefabEntry {
        if (blockId === 'empty') {
            return { id: 'empty', prefab: this.emptyPrefab, breakable: false, score: 0 };
        }

        // Камень
        if (blockId === 'stone') {
            return { id: 'stone', prefab: this.stonePrefab, breakable: false, score: 0 };
        }

        const prefabById: Record<Exclude<BlockId, 'stone' | 'empty'>, Prefab | null> = {
            blue: this.bluePrefab,
            red: this.redPrefab,
            pink: this.pinkPrefab,
            yellow: this.yellowPrefab,
            green: this.greenPrefab,
            orange: this.orangePrefab,
        };

        const prefab = prefabById[blockId as Exclude<BlockId, 'stone' | 'empty'>] ?? null;

        const scoreById: Record<Exclude<BlockId, 'stone' | 'empty'>, number> = {
            blue: 10,
            green: 20,
            orange: 30,
            pink: 40,
            red: 50,
            yellow: 60,
        };

        const score = scoreById[blockId as Exclude<BlockId, 'stone' | 'empty'>] ?? 10;
        return { id: blockId, prefab, breakable: true, score };
    }
}

