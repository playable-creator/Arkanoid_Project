export type BlockId = 'blue' | 'red' | 'pink' | 'yellow' | 'green' | 'orange' | 'stone' | 'empty';

export type LevelGrid = BlockId[][];

export type LevelData = {
    timeSeconds: number;
    baseBallSpeed: number;
    bonusDropChance: number;
    grid: LevelGrid;
};

