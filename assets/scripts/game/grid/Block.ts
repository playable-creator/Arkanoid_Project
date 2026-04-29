import { _decorator, Component } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import type { BlockId } from '../level/LevelTypes';
const { ccclass, property } = _decorator;

@ccclass('Block')
export class Block extends Component {
    @property
    public breakable: boolean = true;

    @property
    public score: number = 10;

    public blockId: BlockId = 'blue';

    private _broken: boolean = false;

    public init(blockId: BlockId, breakable: boolean, score: number) {
        this.blockId = blockId;
        this.breakable = breakable;
        this.score = score;
    }

    public breakBlock() {
        if (this._broken) return;
        if (!this.breakable) return;

        // Чтобы при множественных пересечениях в одном кадре один и тот же блок
        // не мог отправить событие разрушения повторно (node.destroy() асинхронен).
        this._broken = true;
        this.breakable = false;
        const wp = this.node.worldPosition;
        EventManager.emit(GameEvents.BRICK_BROKEN, {
            blockId: this.blockId,
            score: this.score,
            worldX: wp.x,
            worldY: wp.y,
            worldZ: wp.z,
        });
        this.node.destroy();
    }
}

