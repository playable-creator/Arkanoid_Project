import { _decorator, Component } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { LevelCatalog } from './LevelCatalog';
const { ccclass, property } = _decorator;

@ccclass('LevelManager')
export class LevelManager extends Component {
    @property
    public startLevelIndex: number = 1;

    private _currentLevelIndex: number = 1;

    onLoad() {
        this._currentLevelIndex = Math.max(1, this.startLevelIndex);
        EventManager.on(GameEvents.LEVEL_RESTART, this.onRestart, this);
        EventManager.on(GameEvents.LEVEL_NEXT, this.onNext, this);
    }

    start() {
        this.emitLevelLoaded();
    }

    onDestroy() {
        EventManager.off(GameEvents.LEVEL_RESTART, this.onRestart, this);
        EventManager.off(GameEvents.LEVEL_NEXT, this.onNext, this);
    }

    public get currentLevelIndex() {
        return this._currentLevelIndex;
    }

    public loadLevel(levelIndex: number) {
        this._currentLevelIndex = Math.max(1, Math.floor(levelIndex));
        this.emitLevelLoaded();
    }

    public restartCurrent() {
        this.loadLevel(this._currentLevelIndex);
    }

    public loadNext() {
        this.loadLevel(this._currentLevelIndex + 1);
    }

    private onRestart(payload?: { levelIndex?: number }) {
        const idx = payload?.levelIndex ?? this._currentLevelIndex;
        this.loadLevel(idx);
    }

    private onNext(payload?: { levelIndex?: number }) {
        const idx = payload?.levelIndex ?? (this._currentLevelIndex + 1);
        this.loadLevel(idx);
    }

    private emitLevelLoaded() {
        const levelIndex = this._currentLevelIndex;
        const level = LevelCatalog.get(levelIndex);
        EventManager.emit(GameEvents.LEVEL_LOADED, { levelIndex, level });
    }
}

