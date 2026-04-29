import { _decorator, Component, Node, AudioClip, AudioSource } from 'cc';
import { EventManager } from './EventManager';
import { GameEvents } from './game/GameEvents';
import { GameSettings } from './game/settings/GameSettings';

const { ccclass, property } = _decorator;

@ccclass('ButtonClickSfxEntry')
export class ButtonClickSfxEntry {
    @property({ type: Node, tooltip: 'Нода кнопки/спрайта (TOUCH_END)' })
    public node: Node | null = null;

    @property({ type: AudioClip, tooltip: 'Клип для этой кнопки' })
    public clip: AudioClip | null = null;

    @property({ tooltip: 'Громкость для этой кнопки' })
    public volume: number = 1;
}

@ccclass('SoundManager')
export class SoundManager extends Component {
    private audioSourceSong: AudioSource = null!;

    private _savedSongVolume: number = 0;

    // ---------------- Music (старое поведение) ----------------
    @property(AudioClip)
    public song: AudioClip = null!;

    @property
    public musicVolume: number = 0.1;

    @property
    public parallelLoopSfxVolume: number = 0.1;

    // ---------------- SFX: клипы и громкости ----------------
    @property(AudioClip)
    public sfxBrickBroken: AudioClip = null!;

    @property(AudioClip)
    public sfxBounce: AudioClip = null!;

    @property(AudioClip)
    public sfxBallFell: AudioClip = null!;

    @property(AudioClip)
    public sfxLevelFail: AudioClip = null!;

    @property(AudioClip)
    public sfxLevelFail2: AudioClip = null!;

    @property(AudioClip)
    public sfxLevelWin: AudioClip = null!;

    @property(AudioClip)
    public sfxGameWin: AudioClip = null!;

    @property(AudioClip)
    public sfxButtonClick: AudioClip = null!;

    @property(AudioClip)
    public sfxBonusPicked: AudioClip = null!;

    @property
    public sfxBrickBrokenVolume: number = 1;

    @property
    public sfxBounceVolume: number = 1;

    @property
    public sfxBallFellVolume: number = 1;

    @property
    public sfxLevelFailVolume: number = 1;

    @property
    public sfxLevelFail2Volume: number = 1;

    @property
    public sfxLevelWinVolume: number = 1;

    @property
    public sfxGameWinVolume: number = 1;

    @property
    public sfxButtonClickVolume: number = 1;

    @property
    public sfxBonusPickedVolume: number = 1;

    @property({
        type: [ButtonClickSfxEntry],
        tooltip: 'Кнопки со своими звуками клика (Node + Clip + Volume).',
    })
    public buttonClickSfx: ButtonClickSfxEntry[] = [];

    @property({
        type: [Node],
        tooltip: 'LEGACY: Ноды кнопок/спрайтов: TOUCH_END = общий звук клика (sfxButtonClick). Используется если buttonClickSfx пуст.',
    })
    public buttonClickNodes: Node[] = [];

    @property({ tooltip: 'Пул AudioSource для перекрывающихся SFX' })
    public sfxPoolSize: number = 6;

    @property({ tooltip: 'Минимальный интервал (мс) между звуками отскока' })
    public bounceSfxMinIntervalMs: number = 40;

    // NOTE: Ранее тут были микрозадержки для клика/мьюта.
    // Для стабильности на мобильных (iOS/Safari) переключаем звук сразу, без таймингов.

    @property({ tooltip: 'Как долго подавлять обработчик buttonClickNodes после UI_TOGGLE_SOUND (мс)' })
    public suppressButtonClickAfterToggleMs: number = 80;

    @property({ tooltip: 'Окно дедупликации клика (мс): если клик уже сыгрался — не проигрываем ещё раз' })
    public toggleSoundClickDedupWindowMs: number = 140;

    private sfxSources: AudioSource[] = [];
    private _sfxCursor: number = 0;
    private _savedSfxVolumes: number[] = [];
    private _lastBounceSfxAt: number = 0;
    private _suppressButtonClickUntilMs: number = 0;
    private _restartSongOnNextEnable: boolean = false;
    private _buttonHandlers: Map<Node, () => void> = new Map();
    private _lastButtonClickSoundPlayedAtMs: number = 0;

    onLoad() {
        EventManager.on(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundSettingChanged, this);

        // Всегда стартуем со звуком включённым + синхронизируем UI (SoundToggleVisual и т.п.)
        GameSettings.forceSoundOnAtStartup();

        // gameplay -> sfx
        EventManager.on(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.on(GameEvents.BALL_BOUNCED, this.onBallBounced, this);
        EventManager.on(GameEvents.BALL_FELL, this.onBallFell, this);
        EventManager.on(GameEvents.LEVEL_FAIL, this.onLevelFail, this);
        EventManager.on(GameEvents.LEVEL_WIN, this.onLevelWin, this);
        EventManager.on(GameEvents.GAME_WIN, this.onGameWin, this);
        EventManager.on(GameEvents.BONUS_PICKED, this.onBonusPicked, this);

        EventManager.on(GameEvents.UI_TOGGLE_SOUND, this.onUiToggleSound, this);
    }

    start() {
        this.audioSourceSong = this.node.addComponent(AudioSource);
        this.audioSourceSong.clip = this.song;
        this.audioSourceSong.volume = this.musicVolume;
        this.audioSourceSong.loop = true;
        if (this.song) {
            this.audioSourceSong.play();
        }

        this.initSfxPool();
        this.captureBaselineVolumes();
        this.applyMuteState(GameSettings.getSoundEnabled());

        this.bindButtonNodes();
    }

    onDestroy() {
        EventManager.off(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundSettingChanged, this);

        EventManager.off(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.off(GameEvents.BALL_BOUNCED, this.onBallBounced, this);
        EventManager.off(GameEvents.BALL_FELL, this.onBallFell, this);
        EventManager.off(GameEvents.LEVEL_FAIL, this.onLevelFail, this);
        EventManager.off(GameEvents.LEVEL_WIN, this.onLevelWin, this);
        EventManager.off(GameEvents.GAME_WIN, this.onGameWin, this);
        EventManager.off(GameEvents.BONUS_PICKED, this.onBonusPicked, this);

        this.unbindButtonNodes();

        EventManager.off(GameEvents.UI_TOGGLE_SOUND, this.onUiToggleSound, this);

    }

    private initSfxPool() {
        const size = Math.max(1, Math.floor(this.sfxPoolSize));
        this.sfxSources = [];
        this._savedSfxVolumes = [];
        for (let i = 0; i < size; i++) {
            const src = this.node.addComponent(AudioSource);
            src.volume = 0;
            this.sfxSources.push(src);
            this._savedSfxVolumes.push(0);
        }
    }

    private captureBaselineVolumes() {
        this._savedSongVolume = this.audioSourceSong ? this.audioSourceSong.volume : this.musicVolume;
    }

    private applyMuteState(soundEnabled: boolean) {
        if (!this.audioSourceSong) return;

        if (soundEnabled) {
            this.audioSourceSong.volume = this._savedSongVolume;
            if (this._restartSongOnNextEnable) {
                this._restartSongOnNextEnable = false;
                this.restartSongFromStart();
            } else {
                // iOS/Safari: после паузы/мьюта музыка может не возобновиться сама.
                // Пытаемся стартануть снова (если clip задан).
                try {
                    if (this.audioSourceSong.clip && !this.audioSourceSong.playing) {
                        this.audioSourceSong.play();
                    }
                } catch (e) {
                    // ignore
                }
            }
        } else {
            // Сохраняем текущие значения как "базовые", если пользователь менял громкость в рантайме
            this._savedSongVolume = this.audioSourceSong.volume;
            this.audioSourceSong.volume = 0;
        }

        for (let i = 0; i < this.sfxSources.length; i++) {
            this.sfxSources[i].volume = soundEnabled ? this._savedSfxVolumes[i] : 0;
        }
    }

    private onSoundSettingChanged(enabled: boolean) {
        // Мьют/анмьют применяем сразу. Задержки делаем на уровне самого toggle (UI_TOGGLE_SOUND).
        this.applyMuteState(enabled);
    }

    private playSfx(
        clip: AudioClip | null | undefined,
        volume: number,
        opts?: { ignoreSoundEnabled?: boolean },
    ) {
        const ignoreSoundEnabled = !!opts?.ignoreSoundEnabled;
        if (!ignoreSoundEnabled && !GameSettings.getSoundEnabled()) return;
        if (!clip) return;
        if (!this.sfxSources.length) return;

        const idx = this._sfxCursor;
        this._sfxCursor = (this._sfxCursor + 1) % this.sfxSources.length;
        const src = this.sfxSources[idx];

        // Для резких событий останавливаем текущий проигрыш у выбранного источника.
        try {
            src.stop();
        } catch (e) {
            // ignore
        }

        src.clip = clip;
        src.volume = volume;
        this._savedSfxVolumes[idx] = volume;
        src.play();
    }

    private bindButtonNodes() {
        this._buttonHandlers.clear();

        // Новый режим: отдельный клип/громкость для каждой кнопки
        const entries = (this.buttonClickSfx ?? []).filter((e) => !!e?.node && e.node.isValid);
        if (entries.length > 0) {
            for (const e of entries) {
                const n = e.node!;
                const handler = () => {
                    this.playSfx(e.clip, Math.max(0, e.volume));
                };
                this._buttonHandlers.set(n, handler);
                n.off(Node.EventType.TOUCH_END, handler, this);
                n.on(Node.EventType.TOUCH_END, handler, this);
            }
            return;
        }

        // Фолбэк (legacy): один общий клик на все ноды
        for (const n of this.buttonClickNodes) {
            if (!n) continue;
            n.off(Node.EventType.TOUCH_END, this.onButtonClicked, this);
            n.on(Node.EventType.TOUCH_END, this.onButtonClicked, this);
        }
    }

    private unbindButtonNodes() {
        // Новый режим
        for (const [n, handler] of this._buttonHandlers.entries()) {
            if (!n?.isValid) continue;
            n.off(Node.EventType.TOUCH_END, handler, this);
        }
        this._buttonHandlers.clear();

        // Legacy режим
        for (const n of this.buttonClickNodes) {
            if (!n) continue;
            n.off(Node.EventType.TOUCH_END, this.onButtonClicked, this);
        }
    }

    private onButtonClicked() {
        if (Date.now() < this._suppressButtonClickUntilMs) return;

        // Дедупликация: если это та же кнопка-переключатель звука,
        // то `onUiToggleSound` может проигрывать клик принудительно.
        // Записываем время только если звук действительно разрешён.
        if (!GameSettings.getSoundEnabled()) return;
        if (!this.sfxButtonClick) return;
        if (!this.sfxSources.length) return;

        this.playSfx(this.sfxButtonClick, this.sfxButtonClickVolume);
        this._lastButtonClickSoundPlayedAtMs = Date.now();
    }

    private onBrickBroken() {
        this.playSfx(this.sfxBrickBroken, this.sfxBrickBrokenVolume);
    }

    private onBallBounced(_payload?: any) {
        const now = Date.now();
        const minInterval = Math.max(0, this.bounceSfxMinIntervalMs);
        if (now - this._lastBounceSfxAt < minInterval) return;
        this._lastBounceSfxAt = now;

        // Один клип на все отскоки (доска/стена/камень), источник приходит в payload.
        this.playSfx(this.sfxBounce, this.sfxBounceVolume);
    }

    private onBallFell() {
        this.playSfx(this.sfxBallFell, this.sfxBallFellVolume);
    }

    private onLevelFail() {
        // Два звука одновременно (например: "fail" + отдельный "UI/перезапуск").
        this.playSfx(this.sfxLevelFail, this.sfxLevelFailVolume);
        if (this.sfxLevelFail2) {
            this.playSfx(this.sfxLevelFail2, this.sfxLevelFail2Volume);
        }
    }

    private onLevelWin() {
        this.playSfx(this.sfxLevelWin, this.sfxLevelWinVolume);
    }

    private onGameWin() {
        const clip = this.sfxGameWin ?? this.sfxLevelWin;
        const volume = clip === this.sfxGameWin ? this.sfxGameWinVolume : this.sfxLevelWinVolume;
        this.playSfx(clip, volume);
    }

    private onBonusPicked(_payload?: any) {
        this.playSfx(this.sfxBonusPicked, this.sfxBonusPickedVolume);
    }

    private onUiToggleSound() {
        // Никаких задержек/дедупов/супрессов: мгновенно переключаем настройку,
        // а `applyMuteState` просто ставит volume = 0 / восстанавливает volume.
        const nextEnabled = !GameSettings.getSoundEnabled();
        // При включении — по требованию песня стартует с начала.
        if (nextEnabled) {
            this._restartSongOnNextEnable = true;
        }
        GameSettings.setSoundEnabled(nextEnabled);
    }

    private restartSongFromStart() {
        if (!this.audioSourceSong) return;
        try {
            if (this.audioSourceSong.clip) {
                this.audioSourceSong.stop();
                this.audioSourceSong.play();
            }
        } catch (e) {
            // ignore
        }
    }
}

