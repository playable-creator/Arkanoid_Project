import { _decorator, Component, input, Input, EventTouch, Vec2, view } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
const { ccclass, property } = _decorator;

@ccclass('InputController')
export class InputController extends Component {
    @property({ tooltip: 'Когда false — не эмитим события ввода' })
    public inputEnabled: boolean = true;

    private _hadFirstTouch: boolean = false;

    onEnable() {
        input.on(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.on(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.on(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.on(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    onDisable() {
        input.off(Input.EventType.TOUCH_START, this.onTouchStart, this);
        input.off(Input.EventType.TOUCH_MOVE, this.onTouchMove, this);
        input.off(Input.EventType.TOUCH_END, this.onTouchEnd, this);
        input.off(Input.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    public resetFirstTouch() {
        this._hadFirstTouch = false;
    }

    private onTouchStart(e: EventTouch) {
        if (!this.inputEnabled) return;

        const p = this.getSafeTouchPos(e);
        const ui = e.getUILocation();
        EventManager.emit(GameEvents.INPUT_FIRST_TOUCH, { xScreen: p.x, yScreen: p.y, xUi: ui.x, yUi: ui.y });
        this._hadFirstTouch = true;
    }

    private onTouchMove(e: EventTouch) {
        if (!this.inputEnabled) return;

        const p = this.getSafeTouchPos(e);
        const ui = e.getUILocation();
        EventManager.emit(GameEvents.INPUT_DRAG_X, { xScreen: p.x, yScreen: p.y, xUi: ui.x, yUi: ui.y });
    }

    private onTouchEnd(e: EventTouch) {
        if (!this.inputEnabled) return;
        const p = this.getSafeTouchPos(e);
        const ui = e.getUILocation();
        EventManager.emit(GameEvents.INPUT_TOUCH_END, { xScreen: p.x, yScreen: p.y, xUi: ui.x, yUi: ui.y });
    }

    private getSafeTouchPos(e: EventTouch): Vec2 {
        const p = e.getLocation();
        const size = view.getVisibleSize();
        const x = Math.max(0, Math.min(size.width, p.x));
        const y = Math.max(0, Math.min(size.height, p.y));
        return new Vec2(x, y);
    }
}

