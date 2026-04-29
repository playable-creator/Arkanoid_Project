import type { LevelData } from '../LevelTypes';
import { copyPreset } from '../GridPresets';

export const Level01: LevelData = {
    timeSeconds: 100,
    baseBallSpeed: 1050,
    bonusDropChance: 0.15,
    grid: copyPreset('RECT_FULL'),
};
