import type { LevelData } from '../LevelTypes';
import { copyPreset } from '../GridPresets';

export const Level04: LevelData = {
    timeSeconds: 115,
    baseBallSpeed: 1070,
    bonusDropChance: 0.22,
    grid: copyPreset('DIAMOND_STONE_CORE'),
};

