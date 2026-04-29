import { Size, view } from 'cc';

export enum LayoutMode {
    PORTRAIT = 'portrait',
    WIDE_PORTRAIT = 'wide-portrait',
    HORIZONTAL = 'horizontal',
}

export class LayoutModeHelper {
    // Допуск для пограничных значений aspect, чтобы избежать "дребезга"
    // между wide-portrait и horizontal из-за округлений экрана.
    private static readonly ASPECT_EPSILON = 0.01;
    // Глобальный минимальный верхний порог wide-portrait.
    // Даже если в каком-то компоненте остался legacy-порог 1.33,
    // на больших экранах до 1.5 всё равно будет wide-portrait.
    private static readonly MIN_WIDE_PORTRAIT_MAX_ASPECT = 1.5;

    /**
     * Если width/height <= widePortraitMaxAspect, считаем режим portrait-like.
     * Это позволяет на "широких портретах" рисовать как portrait.
     */
    public static getMode(widePortraitMaxAspect: number = 1.33): LayoutMode {
        const size = view.getVisibleSize();
        return this.getModeFromSize(size, widePortraitMaxAspect);
    }

    public static getModeFromSize(size: Size, widePortraitMaxAspect: number = 1.33): LayoutMode {
        const width = Math.max(1, size.width);
        const height = Math.max(1, size.height);
        const aspect = width / height;
        const safeThreshold = Math.max(this.MIN_WIDE_PORTRAIT_MAX_ASPECT, widePortraitMaxAspect);

        if (width <= height) {
            return LayoutMode.PORTRAIT;
        }

        // Включаем небольшой epsilon: например 1.334 при пороге 1.33
        // всё ещё считается wide-portrait, а не horizontal.
        if (aspect <= safeThreshold + this.ASPECT_EPSILON) {
            return LayoutMode.WIDE_PORTRAIT;
        }

        return LayoutMode.HORIZONTAL;
    }

    public static isPortraitLike(mode: LayoutMode): boolean {
        return mode === LayoutMode.PORTRAIT || mode === LayoutMode.WIDE_PORTRAIT;
    }

    public static pickByMode<T>(mode: LayoutMode, portraitValue: T, horizontalValue: T, widePortraitValue: T): T {
        if (mode === LayoutMode.HORIZONTAL) {
            return horizontalValue;
        }
        if (mode === LayoutMode.WIDE_PORTRAIT) {
            return widePortraitValue;
        }
        return portraitValue;
    }
}
