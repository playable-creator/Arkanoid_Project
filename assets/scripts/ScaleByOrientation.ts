import { _decorator, Component, Vec3 } from 'cc';
import { EventManager } from './EventManager';
import { LayoutModeHelper } from './LayoutModeHelper';
const { ccclass, property } = _decorator;

/** Единственный источник scale для ноды по ориентации. Другие компоненты читают getCurrentScale(), не трогают scale сами. */
@ccclass('ScaleByOrientation')
export class ScaleByOrientation extends Component {

    @property({ tooltip: 'Scale в портретной ориентации' })
    portraitScale: number = 1;

    @property({ tooltip: 'Scale в альбомной ориентации (horizontal)' })
    horizontalScale: number = 1;

    @property({ tooltip: 'Scale в Wide Portrait (portrait-like)' })
    widePortraitScale: number = 1;

    @property({ tooltip: 'Макс aspect (width/height) для Wide Portrait' })
    defaultAspectRatio: number = 1.33;

    private _lastWasPortrait: boolean | null = null;

    start() {
        this.applyNow();
        EventManager.on('orientation-changed', this.onOrientationChanged, this);
    }

    onDestroy() {
        EventManager.off('orientation-changed', this.onOrientationChanged, this);
    }

    private onOrientationChanged(_orientation: string) {
        // Используем тот же порог, что и в остальных методах компонента.
        const isPortrait = LayoutModeHelper.isPortraitLike(LayoutModeHelper.getMode(this.defaultAspectRatio));
        if (this._lastWasPortrait === isPortrait) return;
        this.applyNow();
    }

    /** Текущий scale по ориентации (без записи в ноду). Для других компонентов — единственный источник. */
    public getCurrentScale(): number {
        const mode = LayoutModeHelper.getMode(this.defaultAspectRatio);
        const scale = LayoutModeHelper.pickByMode(mode, this.portraitScale, this.horizontalScale, this.widePortraitScale);
        return Math.max(0.01, scale);
    }

    /** Применяет scale в ноду сразу (без ожидания следующего кадра). */
    public applyNow() {
        const mode = LayoutModeHelper.getMode(this.defaultAspectRatio);
        const isPortrait = LayoutModeHelper.isPortraitLike(mode);
        this._lastWasPortrait = isPortrait;
        const scale = this.getCurrentScale();
        this.node.setScale(new Vec3(scale, scale, this.node.scale.z));
    }
}
