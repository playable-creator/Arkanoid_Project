import { _decorator, Component } from 'cc';
import { EventManager } from './EventManager';
import { LayoutMode, LayoutModeHelper } from './LayoutModeHelper';
const { ccclass, property } = _decorator;

@ccclass('EnableByOrientation')
export class EnableByOrientation extends Component {
    @property({ tooltip: 'Включать ноду в Portrait' })
    enableInPortrait: boolean = true;

    @property({ tooltip: 'Включать ноду в Horizontal' })
    enableInHorizontal: boolean = true;

    @property({ tooltip: 'Включать ноду в Wide Portrait' })
    enableInWidePortrait: boolean = true;

    @property({ tooltip: 'Макс aspect (width/height) для Wide Portrait' })
    defaultAspectRatio: number = 1.33;

    private _lastMode: LayoutMode | null = null;

    start() {
        this.applyActiveByOrientation();
        EventManager.on('orientation-changed', this.onOrientationChanged, this);
    }

    onDestroy() {
        EventManager.off('orientation-changed', this.onOrientationChanged, this);
    }

    private onOrientationChanged() {
        const mode = LayoutModeHelper.getMode(this.defaultAspectRatio);
        if (this._lastMode === mode) {
            return;
        }
        this.applyActiveByOrientation();
    }

    private applyActiveByOrientation() {
        const mode = LayoutModeHelper.getMode(this.defaultAspectRatio);
        this._lastMode = mode;

        const shouldBeActive = LayoutModeHelper.pickByMode(
            mode,
            this.enableInPortrait,
            this.enableInHorizontal,
            this.enableInWidePortrait
        );
        this.node.active = shouldBeActive;
    }
}
