import type { LevelData } from './LevelTypes';
import { Level01 } from './levels/Level01';
import { Level02 } from './levels/Level02';
import { Level03 } from './levels/Level03';
import { Level04 } from './levels/Level04';
import { Level05 } from './levels/Level05';

const LEVELS: Record<number, LevelData> = {
    1: Level01,
    2: Level02,
    3: Level03,
    4: Level04,
    5: Level05,
};

export class LevelCatalog {
    public static has(levelIndex: number): boolean {
        const idx = Math.max(1, Math.floor(levelIndex));
        return !!LEVELS[idx];
    }

    public static getLastIndex(): number {
        const keys = Object.keys(LEVELS).map((k) => Number(k)).filter((n) => Number.isFinite(n));
        if (keys.length === 0) return 1;
        return Math.max(...keys);
    }

    public static get(levelIndex: number): LevelData {
        const idx = Math.max(1, Math.floor(levelIndex));
        return LEVELS[idx] ?? LEVELS[1];
    }
}

