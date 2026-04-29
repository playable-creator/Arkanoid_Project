import { _decorator, Component, Node, Sprite } from 'cc';
import { EventManager } from '../EventManager';
import { GameEvents } from '../game/GameEvents';
import { Utils } from '../Utils';
const { ccclass, property } = _decorator;

@ccclass('MainMenuUI')
export class MainMenuUI extends Component {
    @property({ type: Node })
    public root: Node | null = null;

    @property({ type: Sprite, tooltip: 'Sprite-нодa, по которой тапаем для старта (без Button)' })
    public startButtonSprite: Sprite | null = null;

    @property({ type: Sprite, tooltip: 'Sprite-нодa, по которой тапаем для звука (без Button)' })
    public soundToggleSprite: Sprite | null = null;

    start() {
        this.startButtonSprite?.node.on(Node.EventType.TOUCH_END, this.onStartClicked, this);
        this.soundToggleSprite?.node.on(Node.EventType.TOUCH_END, this.onSoundToggleClicked, this);
    }

    onDestroy() {
        this.startButtonSprite?.node.off(Node.EventType.TOUCH_END, this.onStartClicked, this);
        this.soundToggleSprite?.node.off(Node.EventType.TOUCH_END, this.onSoundToggleClicked, this);
    }

    public setVisible(visible: boolean) {
        const n = this.root ?? this.node;
        n.active = visible;
    }

    public async fadeOutAndHide(duration: number = 0.25) {
        // Сначала гасим именно кнопку старта (как просили),
        // затем прячем весь контейнер меню.
        await this.fadeOutStartButton(duration);

        const n = this.root ?? this.node;
        await Utils.animateFadeOut(n, duration);
        n.active = false;
    }

    /** Отдельно гасит только кнопку Start (не трогая root). */
    public async fadeOutStartButton(duration: number = 0.25) {
        const startNode = this.startButtonSprite?.node ?? null;
        if (!startNode) return;
        this.disableStartButtonInput();
        await Utils.animateFadeOut(startNode, duration);
    }

    private onStartClicked() {
        // Сразу выключаем интерактив, чтобы повторные тапы не проходили
        // (кнопка может ещё быть видима, пока идёт fade-out).
        this.disableStartButtonInput();
        EventManager.emit(GameEvents.UI_START);
    }

    private disableStartButtonInput() {
        const startNode = this.startButtonSprite?.node ?? null;
        if (!startNode) return;
        startNode.off(Node.EventType.TOUCH_END, this.onStartClicked, this);
        // Жёстко стопаем системные события на ноде (веб/мобилки).
        startNode.pauseSystemEvents(true);
    }

    private onSoundToggleClicked() {
        // Только сигнал "кликнули". Логику переключения (с задержками/кликом) делает SoundManager.
        EventManager.emit(GameEvents.UI_TOGGLE_SOUND, {});
    }
}

