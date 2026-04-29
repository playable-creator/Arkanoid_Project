import type { LevelData } from '../LevelTypes';
import { copyPreset } from '../GridPresets';

export const Level02: LevelData = {
    timeSeconds: 120,
    baseBallSpeed: 1100,
    bonusDropChance: 0.17,
    grid: copyPreset('HEART'),
};
