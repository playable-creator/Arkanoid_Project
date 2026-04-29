import { _decorator, Component, Node, UIOpacity, UITransform } from 'cc';
import { EventManager } from '../EventManager';
import { GameEvents } from '../game/GameEvents';
import { GameSettings } from '../game/settings/GameSettings';
const { ccclass, property } = _decorator;

@ccclass('SoundToggleVisual')
export class SoundToggleVisual extends Component {
    @property({ type: Node, tooltip: 'Нода спрайта "выключен звук" (обычно дочерняя, например SoundButtonOff)' })
    public offOverlay: Node | null = null;

    @property({ tooltip: 'Как часто самосинхронизировать визуал (мс). 0 = отключено.' })
    public resyncIntervalMs: number = 250;

    private _nextResyncAtMs: number = 0;
    private _lastAppliedEnabled: boolean | null = null;

    start() {
        EventManager.on(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundChanged, this);

        // Синхронизируемся с текущим состоянием
        this.applyOpacity(GameSettings.getSoundEnabled());
    }

    onDestroy() {
        EventManager.off(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundChanged, this);
    }

    private onSoundChanged(enabled: boolean) {
        this.applyOpacity(enabled);
    }

    update(_dt: number) {
        const interval = Math.max(0, Math.floor(this.resyncIntervalMs));
        if (interval <= 0) return;
        const now = Date.now();
        if (now < this._nextResyncAtMs) return;
        this._nextResyncAtMs = now + interval;

        const enabled = GameSettings.getSoundEnabled();
        if (this._lastAppliedEnabled === null || enabled !== this._lastAppliedEnabled) {
            this.applyOpacity(enabled);
        }
    }

    private applyOpacity(soundEnabled: boolean) {
        const n = this.offOverlay;
        if (!n) return;

        // Для работы UIOpacity нода должна быть UI-нодой (с UITransform).
        if (!n.getComponent(UITransform)) {
            n.addComponent(UITransform);
        }

        let op = n.getComponent(UIOpacity);
        if (!op) {
            op = n.addComponent(UIOpacity);
        }

        // Когда звук ВЫКЛ — показываем overlay (255). Когда звук ВКЛ — скрываем (0).
        op.opacity = soundEnabled ? 0 : 255;
        this._lastAppliedEnabled = soundEnabled;
    }
}
