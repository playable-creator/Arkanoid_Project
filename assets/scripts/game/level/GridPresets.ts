import type { LevelGrid } from './LevelTypes';

/**
 * Готовые шаблоны grid (10 колонок), чтобы копировать в LevelXX.ts.
 * Формат совместим с LevelData.grid.
 */
export const GridPresets: Record<string, LevelGrid> = {
    // ===== Геометрические фигуры =====
    RECT_FULL: [
        ['blue', 'red', 'yellow', 'green', 'orange', 'pink', 'blue', 'red', 'yellow', 'green'],
        ['red', 'yellow', 'green', 'orange', 'pink', 'blue', 'red', 'yellow', 'green', 'orange'],
        ['yellow', 'green', 'orange', 'pink', 'blue', 'red', 'yellow', 'green', 'orange', 'pink'],
        ['green', 'orange', 'pink', 'blue', 'red', 'yellow', 'green', 'orange', 'pink', 'blue'],
        ['orange', 'pink', 'blue', 'red', 'yellow', 'green', 'orange', 'pink', 'blue', 'red'],
        ['pink', 'blue', 'red', 'yellow', 'green', 'orange', 'pink', 'blue', 'red', 'yellow'],
    ],

    RECT_FRAME: [
        ['red', 'yellow', 'green', 'blue', 'orange', 'pink', 'blue', 'green', 'yellow', 'red'],
        ['yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'yellow'],
        ['green', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'green'],
        ['blue', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'blue'],
        ['orange', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'orange'],
        ['pink', 'blue', 'green', 'yellow', 'red', 'red', 'yellow', 'green', 'blue', 'pink'],
    ],

    TRIANGLE_UP: [
        ['empty', 'empty', 'empty', 'empty', 'red', 'yellow', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'orange', 'green', 'blue', 'pink', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'yellow', 'green', 'blue', 'pink', 'red', 'orange', 'empty', 'empty'],
        ['empty', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'orange', 'empty'],
        ['blue', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'orange'],
        ['green', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red'],
        ['yellow', 'green', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink'],
    ],

    TRIANGLE_DOWN: [
        ['blue', 'green', 'yellow', 'orange', 'red', 'pink', 'orange', 'yellow', 'green', 'blue'],
        ['empty', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'empty'],
        ['empty', 'empty', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'orange', 'red', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'empty', 'yellow', 'empty', 'empty', 'empty', 'empty'],
    ],

    DIAMOND: [
        ['empty', 'empty', 'empty', 'empty', 'pink', 'red', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'orange', 'yellow', 'green', 'blue', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty'],
        ['empty', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'empty'],
        ['empty', 'empty', 'blue', 'green', 'yellow', 'orange', 'red', 'pink', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'pink', 'blue', 'green', 'yellow', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'red', 'pink', 'empty', 'empty', 'empty', 'empty'],
    ],

    DIAMOND_RING: [
        ['empty', 'empty', 'empty', 'empty', 'red', 'orange', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'yellow', 'empty', 'empty', 'green', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'blue', 'empty', 'empty', 'empty', 'empty', 'pink', 'empty', 'empty'],
        ['empty', 'red', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'orange', 'empty'],
        ['empty', 'empty', 'pink', 'empty', 'empty', 'empty', 'empty', 'blue', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'green', 'empty', 'empty', 'yellow', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'orange', 'red', 'empty', 'empty', 'empty', 'empty'],
    ],

    CIRCLE_PIXEL: [
        ['empty', 'empty', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'empty', 'empty'],
        ['empty', 'orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'pink', 'red', 'empty'],
        ['orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'pink', 'red'],
        ['yellow', 'green', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'blue', 'pink'],
        ['empty', 'green', 'blue', 'empty', 'empty', 'empty', 'empty', 'orange', 'yellow', 'empty'],
        ['empty', 'empty', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'empty', 'empty'],
    ],

    HEXAGON: [
        ['empty', 'empty', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'empty', 'empty'],
        ['empty', 'orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'pink', 'red', 'empty'],
        ['orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'pink', 'red'],
        ['orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'pink', 'red'],
        ['empty', 'green', 'blue', 'empty', 'empty', 'empty', 'empty', 'orange', 'yellow', 'empty'],
        ['empty', 'empty', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'red', 'orange', 'yellow', 'green', 'empty', 'empty', 'empty'],
    ],

    X_SHAPE: [
        ['red', 'orange', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'yellow', 'green'],
        ['empty', 'yellow', 'green', 'empty', 'empty', 'empty', 'empty', 'blue', 'pink', 'empty'],
        ['empty', 'empty', 'blue', 'pink', 'empty', 'empty', 'red', 'orange', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'red', 'orange', 'yellow', 'green', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'blue', 'pink', 'empty', 'empty', 'red', 'orange', 'empty', 'empty'],
        ['empty', 'yellow', 'green', 'empty', 'empty', 'empty', 'empty', 'blue', 'pink', 'empty'],
        ['red', 'orange', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'yellow', 'green'],
    ],

    STAIRS_RIGHT: [
        ['red', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
        ['orange', 'yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
        ['green', 'blue', 'pink', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
        ['yellow', 'green', 'blue', 'red', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty'],
        ['orange', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty', 'empty', 'empty', 'empty'],
        ['red', 'orange', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty', 'empty', 'empty'],
        ['blue', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty', 'empty'],
        ['pink', 'blue', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty'],
    ],

    WAVES: [
        ['empty', 'green', 'blue', 'empty', 'empty', 'yellow', 'orange', 'empty', 'empty', 'pink'],
        ['green', 'blue', 'empty', 'empty', 'yellow', 'orange', 'empty', 'empty', 'pink', 'red'],
        ['blue', 'empty', 'empty', 'yellow', 'orange', 'empty', 'empty', 'pink', 'red', 'empty'],
        ['empty', 'empty', 'yellow', 'orange', 'empty', 'empty', 'pink', 'red', 'empty', 'empty'],
        ['empty', 'yellow', 'orange', 'empty', 'empty', 'pink', 'red', 'empty', 'empty', 'green'],
        ['yellow', 'orange', 'empty', 'empty', 'pink', 'red', 'empty', 'empty', 'green', 'blue'],
    ],

    // ===== Немного "рисунков" =====
    ROCKET: [
        ['empty', 'empty', 'empty', 'red', 'red', 'red', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'red', 'orange', 'orange', 'orange', 'red', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'red', 'red', 'red', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'red', 'red', 'yellow', 'yellow', 'red', 'red', 'empty', 'empty'],
        ['empty', 'red', 'red', 'blue', 'blue', 'blue', 'blue', 'red', 'red', 'empty'],
        ['red', 'red', 'empty', 'blue', 'pink', 'green', 'blue', 'empty', 'red', 'red'],
        ['empty', 'empty', 'empty', 'green', 'empty', 'empty', 'green', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'green', 'empty', 'empty', 'empty', 'empty', 'green', 'empty', 'empty'],
        ['empty', 'green', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'green', 'empty'],
    ],

    SMILE: [
        ['empty', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange', 'empty'],
        ['yellow', 'yellow', 'empty', 'empty', 'green', 'blue', 'empty', 'empty', 'yellow', 'yellow'],
        ['orange', 'yellow', 'empty', 'empty', 'blue', 'green', 'empty', 'empty', 'yellow', 'orange'],
        ['yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange'],
        ['orange', 'empty', 'yellow', 'yellow', 'pink', 'red', 'yellow', 'yellow', 'empty', 'yellow'],
        ['empty', 'yellow', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'orange', 'empty'],
        ['empty', 'empty', 'yellow', 'orange', 'yellow', 'orange', 'yellow', 'orange', 'empty', 'empty'],
    ],

    HEART: [
        ['empty', 'pink', 'pink', 'empty', 'pink', 'pink', 'empty', 'pink', 'pink', 'empty'],
        ['pink', 'red', 'red', 'pink', 'red', 'red', 'pink', 'red', 'red', 'pink'],
        ['pink', 'red', 'red', 'red', 'red', 'red', 'red', 'red', 'red', 'pink'],
        ['empty', 'pink', 'red', 'red', 'red', 'red', 'red', 'red', 'pink', 'empty'],
        ['empty', 'empty', 'pink', 'red', 'red', 'red', 'red', 'pink', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'pink', 'red', 'red', 'pink', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'pink', 'pink', 'empty', 'empty', 'empty', 'empty'],
    ],

    HOURGLASS: [
        ['yellow', 'orange', 'red', 'pink', 'blue', 'green', 'pink', 'red', 'orange', 'yellow'],
        ['empty', 'yellow', 'orange', 'red', 'pink', 'blue', 'green', 'orange', 'yellow', 'empty'],
        ['empty', 'empty', 'yellow', 'orange', 'red', 'pink', 'blue', 'yellow', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'yellow', 'orange', 'red', 'orange', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'blue', 'pink', 'green', 'pink', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'green', 'blue', 'pink', 'red', 'orange', 'yellow', 'empty', 'empty'],
        ['empty', 'green', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'empty'],
        ['green', 'blue', 'pink', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red'],
    ],

    DIAMOND_STONE_CORE: [
        ['empty', 'empty', 'empty', 'empty', 'red', 'orange', 'empty', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'yellow', 'green', 'blue', 'pink', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'red', 'orange', 'stone', 'stone', 'blue', 'pink', 'empty', 'empty'],
        ['empty', 'pink', 'red', 'stone', 'empty', 'empty', 'stone', 'pink', 'red', 'empty'],
        ['empty', 'empty', 'blue', 'green', 'stone', 'stone', 'red', 'pink', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'pink', 'blue', 'green', 'yellow', 'empty', 'empty', 'empty'],
        ['empty', 'empty', 'empty', 'empty', 'orange', 'red', 'empty', 'empty', 'empty', 'empty'],
    ],

    RING_STONE_PILLARS: [
        ['empty', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'orange', 'yellow', 'empty'],
        ['orange', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'green'],
        ['yellow', 'empty', 'stone', 'empty', 'empty', 'empty', 'empty', 'stone', 'empty', 'blue'],
        ['green', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'pink'],
        ['blue', 'empty', 'stone', 'empty', 'empty', 'empty', 'empty', 'stone', 'empty', 'red'],
        ['pink', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'empty', 'orange'],
        ['empty', 'red', 'orange', 'yellow', 'green', 'blue', 'pink', 'red', 'orange', 'empty'],
    ],

    ZIGZAG_STONE_SPICE: [
        ['red', 'orange', 'yellow', 'empty', 'empty', 'green', 'blue', 'pink', 'empty', 'empty'],
        ['empty', 'red', 'orange', 'yellow', 'empty', 'empty', 'green', 'blue', 'pink', 'empty'],
        ['empty', 'empty', 'red', 'stone', 'yellow', 'empty', 'empty', 'green', 'stone', 'pink'],
        ['orange', 'empty', 'empty', 'red', 'orange', 'yellow', 'empty', 'empty', 'green', 'blue'],
        ['yellow', 'green', 'empty', 'empty', 'red', 'orange', 'yellow', 'empty', 'empty', 'pink'],
        ['stone', 'blue', 'pink', 'empty', 'empty', 'red', 'orange', 'yellow', 'empty', 'green'],
        ['orange', 'stone', 'blue', 'pink', 'empty', 'empty', 'red', 'orange', 'yellow', 'empty'],
        ['green', 'blue', 'stone', 'pink', 'red', 'empty', 'empty', 'yellow', 'orange', 'red'],
    ],

    TEST: [
        ['red'],

    ],
};

//RECT_FULL, HEART, HOURGLASS, DIAMOND_STONE_CORE, ZIGZAG_STONE_SPICE

//TRIANGLE_UP, DIAMOND, HEXAGON, STAIRS_RIGHT, WAVES
/**
 * Быстрый helper: скопируй `grid: copyPreset('ROCKET'),` в свой уровень.
 */
export function copyPreset(name: keyof typeof GridPresets): LevelGrid {
    return GridPresets[name].map((row) => [...row]);
}

