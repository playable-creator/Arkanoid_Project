import type { LevelData } from '../LevelTypes';
import { copyPreset } from '../GridPresets';

export const Level03: LevelData = {
    timeSeconds: 110,
    baseBallSpeed: 1150,
    bonusDropChance: 0.2,
    grid: copyPreset('HOURGLASS'),
};

