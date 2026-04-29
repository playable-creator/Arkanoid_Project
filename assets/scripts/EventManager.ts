import { _decorator, Component, Node, EventTarget } from 'cc';
const { ccclass, property } = _decorator;

@ccclass('EventManager')
export class EventManager extends Component {

    private static eventTarget: EventTarget = new EventTarget();

    start() {}

    update(deltaTime: number) {}

    /**
     * Подписка на событие
     */
    public static on(type: string, callback: (...args: any[]) => void, target?: any) {
        this.eventTarget.on(type, callback, target);
    }

    /**
     * Отписка от события
     */
    public static off(type: string, callback: (...args: any[]) => void, target?: any) {
        this.eventTarget.off(type, callback, target);
    }

    /**
     * Отправка события
     */
    public static emit(type: string, ...args: any[]) {
        this.eventTarget.emit(type, ...args);
    }

    /**
     * Отписка от всех событий
     */
    public static targetOff(target: any) {
        this.eventTarget.targetOff(target);
    }
}