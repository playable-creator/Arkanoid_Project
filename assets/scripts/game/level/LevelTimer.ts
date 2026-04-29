import { _decorator, Component } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
const { ccclass } = _decorator;

@ccclass('LevelTimer')
export class LevelTimer extends Component {
    private _timeLeft: number = 0;
    private _running: boolean = false;
    private _lastWholeSeconds: number = -1;

    public startTimer(seconds: number) {
        // Если нода/компонент выключены (например, из-за стартовых fade/active),
        // update() не будет вызываться и таймер "встанет".
        this.enabled = true;
        this.node.active = true;

        this._timeLeft = Math.max(0, seconds);
        this._running = true;
        this._lastWholeSeconds = Math.ceil(this._timeLeft);
        EventManager.emit(GameEvents.TIMER_TICK, { secondsLeft: this._lastWholeSeconds });
    }

    public stopTimer() {
        this._running = false;
    }

    public get timeLeft() {
        return this._timeLeft;
    }

    update(dt: number) {
        if (!this._running) return;
        this._timeLeft = Math.max(0, this._timeLeft - dt);
        const whole = Math.ceil(this._timeLeft);
        if (whole !== this._lastWholeSeconds) {
            this._lastWholeSeconds = whole;
            EventManager.emit(GameEvents.TIMER_TICK, { secondsLeft: whole });
        }
        if (this._timeLeft <= 0) {
            this._running = false;
            EventManager.emit(GameEvents.TIMER_EXPIRED);
        }
    }
}

