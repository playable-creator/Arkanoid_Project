import type { LevelData } from '../LevelTypes';
import { copyPreset } from '../GridPresets';

export const Level05: LevelData = {
    timeSeconds: 125,
    baseBallSpeed: 1170,
    bonusDropChance: 0.25,
    grid: copyPreset('ZIGZAG_STONE_SPICE'),
};

