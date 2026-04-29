import { sys } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';

const KEY_SOUND_ENABLED = 'arkanoid.sound.enabled';

export class GameSettings {
    private static _soundEnabledCache: boolean | null = null;

    public static getSoundEnabled(): boolean {
        // iOS/Safari (особенно в webview/iframe) иногда даёт странное поведение localStorage.
        // Поэтому держим in-memory cache как fallback.
        try {
            const v = sys.localStorage.getItem(KEY_SOUND_ENABLED);
            if (v === null || v === undefined || v === '') {
                return this._soundEnabledCache ?? true;
            }
            const enabled = v === '1' || v === 'true';
            this._soundEnabledCache = enabled;
            return enabled;
        } catch (e) {
            return this._soundEnabledCache ?? true;
        }
    }

    /**
     * На старте игры всегда включаем звук и синхронизируем UI/аудио через событие.
     * (Требование: со старта звук всегда включён.)
     */
    public static forceSoundOnAtStartup() {
        // Включаем звук только если настройка ещё ни разу не сохранялась.
        // Иначе не перетираем выбор пользователя (важно для мобильных).
        try {
            const v = sys.localStorage.getItem(KEY_SOUND_ENABLED);
            if (v === null || v === undefined || v === '') {
                this.setSoundEnabled(true);
            } else {
                // На всякий случай синхронизируем кэш с сохранённым значением.
                this.getSoundEnabled();
            }
        } catch (e) {
            if (this._soundEnabledCache === null) {
                this.setSoundEnabled(true);
            }
        }
    }

    public static setSoundEnabled(enabled: boolean) {
        this._soundEnabledCache = enabled;
        try {
            sys.localStorage.setItem(KEY_SOUND_ENABLED, enabled ? '1' : '0');
        } catch (e) {
            // ignore storage failure; cache will keep runtime consistent
        }
        EventManager.emit(GameEvents.SETTINGS_SOUND_CHANGED, enabled);
    }

    public static toggleSound(): boolean {
        const next = !this.getSoundEnabled();
        this.setSoundEnabled(next);
        return next;
    }
}

