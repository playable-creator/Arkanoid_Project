import { _decorator, Prefab } from 'cc';
import { BonusKind, BonusKindType } from './BonusKind';
const { ccclass, property } = _decorator;

@ccclass('BonusDropEntry')
export class BonusDropEntry {
    @property({ type: Prefab, tooltip: 'Префаб бонуса (должен иметь UITransform на корне или дочерних)' })
    public prefab: Prefab | null = null;

    @property({ type: BonusKindType })
    public kind: BonusKind = BonusKind.SpeedUp;
}
