import { _decorator, Component, Node, UIOpacity, UITransform } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { GameStateId } from './GameStateId';
import { LevelManager } from '../level/LevelManager';
import { InputController } from '../input/InputController';
import { PaddleController } from '../entities/PaddleController';
import { BallController } from '../entities/BallController';
import { BallGroupManager } from '../ball/BallGroupManager';
import { MainMenuUI } from '../../ui/MainMenuUI';
import { HUDController } from '../../ui/HUDController';
import { Utils } from '../../Utils';
import { LevelCatalog } from '../level/LevelCatalog';
import { LevelTimer } from '../level/LevelTimer';
const { ccclass, property } = _decorator;

@ccclass('GameStateMachine')
export class GameStateMachine extends Component {
    @property({ type: LevelManager })
    public levelManager: LevelManager | null = null;

    @property({ type: InputController })
    public inputController: InputController | null = null;

    @property({ type: PaddleController })
    public paddle: PaddleController | null = null;

    @property({ type: BallController })
    public ball: BallController | null = null;

    @property({ type: MainMenuUI })
    public mainMenuUI: MainMenuUI | null = null;

    @property({ type: HUDController })
    public hud: HUDController | null = null;

    @property({ type: LevelTimer })
    public levelTimer: LevelTimer | null = null;

    @property({ type: Node, tooltip: 'Подсказка "TapToStartText": видна только в самом начале игры до первого drag' })
    public tapToStartNode: Node | null = null;

    @property({ tooltip: 'Длительность fade-out для TapToStartText (сек)' })
    public tapToStartFadeOutDuration: number = 0.25;

    @property({ type: [Node], tooltip: 'Ноды, которые надо fade-in после старта (grid/paddle/ball/HUD контейнеры)' })
    public fadeInNodes: Node[] = [];

    @property({ type: [Node], tooltip: 'Ноды, которые надо fade-out и скрыть после старта игры (например: туториал/оверлеи/подложки меню)' })
    public fadeOutNodes: Node[] = [];

    @property({ type: [Node], tooltip: 'Ноды для плавного перехода между уровнями (обычно те же, что fadeInNodes: grid/paddle/ball)' })
    public levelTransitionNodes: Node[] = [];

    @property({ type: Node, tooltip: 'Экран финальной победы (обычно StoreManagerNode)' })
    public finalWinScreenNode: Node | null = null;

    @property({ type: [Node], tooltip: 'Ноды, которые надо скрыть на общей победе (fade-out + active=false)' })
    public finalWinFadeOutNodes: Node[] = [];

    @property({ type: [Node], tooltip: 'Ноды, которые надо показать на общей победе (fade-in). Если пусто — используется finalWinScreenNode.' })
    public finalWinFadeInNodes: Node[] = [];

    @property({ tooltip: 'Длительность fade-перехода на экране общей победы (сек). Если <= 0, берётся levelTransitionDuration.' })
    public finalWinTransitionDuration: number = 0.45;

    @property({ type: Node, tooltip: 'Контейнер экрана поражения (FailContainerNode)' })
    public failScreenNode: Node | null = null;

    @property({ type: [Node], tooltip: 'Ноды, которые надо скрыть при поражении (fade-out + active=false)' })
    public failFadeOutNodes: Node[] = [];

    @property({ type: [Node], tooltip: 'Ноды, которые надо показать при поражении (fade-in). Если пусто — используется failScreenNode.' })
    public failFadeInNodes: Node[] = [];

    @property({ type: Node, tooltip: 'Кнопка в FailContainerNode для рестарта текущего уровня' })
    public failRestartButtonNode: Node | null = null;

    @property({ tooltip: 'Длительность fade-перехода на экране поражения (сек). Если <= 0, берётся levelTransitionDuration.' })
    public failTransitionDuration: number = 0.35;

    @property({ tooltip: 'Длительность fade между уровнями (сек)' })
    public levelTransitionDuration: number = 0.35;

    @property({ tooltip: 'Начальное количество шариков/жизней' })
    public startLives: number = 3;

    private _state: GameStateId = GameStateId.BOOT;
    private _lives: number = 3;
    private _startInProgress: boolean = false;
    private _interLevelInProgress: boolean = false;
    private _failScreenShown: boolean = false;
    private _tapToStartDismissed: boolean = false;

    onLoad() {
        EventManager.on(GameEvents.UI_START, this.onUiStart, this);
        EventManager.on(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouch, this);
        EventManager.on(GameEvents.INPUT_DRAG_X, this.onDragX, this);
        EventManager.on(GameEvents.BALL_LOST, this.onBallLost, this);
        EventManager.on(GameEvents.TIMER_EXPIRED, this.onTimerExpired, this);
        EventManager.on(GameEvents.BRICKS_ALL_BROKEN, this.onAllBricksBroken, this);
        this.bindFailButton();

        this.autowireIfMissing();
        this._lives = Math.max(0, Math.floor(this.startLives));
    }

    start() {
        this.setState(GameStateId.BOOT);
        this.setState(GameStateId.MAIN_MENU);
    }

    onDestroy() {
        EventManager.off(GameEvents.UI_START, this.onUiStart, this);
        EventManager.off(GameEvents.INPUT_FIRST_TOUCH, this.onFirstTouch, this);
        EventManager.off(GameEvents.INPUT_DRAG_X, this.onDragX, this);
        EventManager.off(GameEvents.BALL_LOST, this.onBallLost, this);
        EventManager.off(GameEvents.TIMER_EXPIRED, this.onTimerExpired, this);
        EventManager.off(GameEvents.BRICKS_ALL_BROKEN, this.onAllBricksBroken, this);
        this.unbindFailButton();
    }

    public get state() {
        return this._state;
    }

    public setState(next: GameStateId) {
        if (this._state === next) return;

        this.onExitState(this._state);
        this._state = next;
        this.onEnterState(next);
    }

    private onEnterState(state: GameStateId) {
        switch (state) {
            case GameStateId.BOOT:
                this.mainMenuUI?.setVisible(false);
                this.hud?.setVisible(false);
                this.setGameplayInputEnabled(false);
                break;

            case GameStateId.MAIN_MENU:
                this.autowireIfMissing();
                this.mainMenuUI?.setVisible(true);
                this.hud?.setVisible(false);
                this.setGameplayInputEnabled(false);
                if (this.inputController) this.inputController.resetFirstTouch();
                this.setTapToStartVisible(false, true);
                this._tapToStartDismissed = false;
                break;

            case GameStateId.LEVEL_TRANSITION:
                this.autowireIfMissing();
                this.mainMenuUI?.setVisible(false);
                this.hud?.setVisible(true);
                this.setGameplayInputEnabled(false);
                this.levelManager?.restartCurrent();
                {
                    const levelIdx = this.levelManager?.currentLevelIndex ?? 1;
                    const level = LevelCatalog.get(levelIdx);
                    this.getGameplayBall()?.applyLevelBaseSpeed(level.baseBallSpeed);
                    this.hud?.setTimeLeft(level.timeSeconds);
                    this.levelTimer?.stopTimer();
                }
                this.prepareReadyOnPaddle();
                break;

            case GameStateId.READY_ON_PADDLE:
                this.autowireIfMissing();
                this.mainMenuUI?.setVisible(false);
                this.hud?.setVisible(true);
                this.prepareReadyOnPaddle();
                this.setTapToStartVisible(!this._tapToStartDismissed, true);
                this.setGameplayInputEnabled(true);
                break;

            case GameStateId.PLAYING:
                this.autowireIfMissing();
                this.mainMenuUI?.setVisible(false);
                this.hud?.setVisible(true);
                this.setGameplayInputEnabled(true);
                // Если уже играем — подсказка не должна появляться.
                this.setTapToStartVisible(false, true);
                {
                    const levelIdx = this.levelManager?.currentLevelIndex ?? 1;
                    const level = LevelCatalog.get(levelIdx);
                    this.levelTimer?.startTimer(level.timeSeconds);
                }
                break;

            case GameStateId.LEVEL_WIN:
                if (this._interLevelInProgress) break;
                this._interLevelInProgress = true;
                EventManager.emit(GameEvents.LEVEL_WIN);
                void this.runInterLevelWin();
                break;

            case GameStateId.LEVEL_FAIL:
                if (this._interLevelInProgress) break;
                this._interLevelInProgress = true;
                EventManager.emit(GameEvents.LEVEL_FAIL);
                void this.runFailScreen();
                break;

            case GameStateId.GAME_WIN:
                this.autowireIfMissing();
                this.setGameplayInputEnabled(false);
                this.levelTimer?.stopTimer();
                this.mainMenuUI?.setVisible(false);
                EventManager.emit(GameEvents.GAME_WIN);
                break;
        }
    }

    private onExitState(_state: GameStateId) {
        // Пока нечего убирать. Расширим на туториал/таймер/бонусы.
        if (_state === GameStateId.PLAYING) {
            this.levelTimer?.stopTimer();
        }
    }

    private bindFailButton() {
        if (!this.failRestartButtonNode) return;
        this.failRestartButtonNode.off(Node.EventType.TOUCH_START, this.onFailRestartPressed, this);
        this.failRestartButtonNode.on(Node.EventType.TOUCH_START, this.onFailRestartPressed, this);
    }

    private unbindFailButton() {
        if (!this.failRestartButtonNode) return;
        this.failRestartButtonNode.off(Node.EventType.TOUCH_START, this.onFailRestartPressed, this);
    }

    /** Шар для геймплея: приоритет у BallGroupManager.primaryBall, иначе поле Ball в инспекторе. */
    private getGameplayBall(): BallController | null {
        const scene = this.node.scene;
        if (scene) {
            const bgm = scene.getComponentInChildren(BallGroupManager);
            if (bgm?.primaryBall?.node?.isValid) return bgm.primaryBall;

            // Иногда `primaryBall` остаётся ссылкой на уже уничтоженную ноду (редкий кейс при гонках с бонусами).
            // Тогда подбираем любой валидный шар на сцене.
            const allBalls = scene.getComponentsInChildren(BallController);
            for (const b of allBalls) {
                if (b?.node?.isValid) return b;
            }
        }
        if (this.ball?.node?.isValid) return this.ball;
        return null;
    }

    private autowireIfMissing() {
        const scene = this.node.scene;
        if (!scene) return;

        if (!this.levelManager) {
            this.levelManager = scene.getComponentInChildren(LevelManager);
        }
        if (!this.inputController) {
            this.inputController = scene.getComponentInChildren(InputController);
        }
        if (!this.paddle) {
            this.paddle = scene.getComponentInChildren(PaddleController);
        }
        if (!this.ball) {
            const bgm = scene.getComponentInChildren(BallGroupManager);
            if (bgm?.primaryBall) {
                this.ball = bgm.primaryBall;
            } else {
                this.ball = scene.getComponentInChildren(BallController);
            }
        }
        if (!this.mainMenuUI) {
            this.mainMenuUI = scene.getComponentInChildren(MainMenuUI);
        }
        if (!this.hud) {
            this.hud = scene.getComponentInChildren(HUDController);
        }
        if (!this.levelTimer) {
            this.levelTimer = scene.getComponentInChildren(LevelTimer);
        }
    }

    private prepareReadyOnPaddle() {
        const ball = this.getGameplayBall();
        if (ball) {
            ball.attachToPaddle();
            return;
        }

        // Фолбэк: если вдруг `getGameplayBall()` вернул null (редкий кейс гонок),
        // пытаемся найти любой валидный шар на сцене.
        const scene = this.node.scene;
        const allBalls = scene?.getComponentsInChildren(BallController) ?? [];
        for (const b of allBalls) {
            if (b?.node?.isValid) {
                b.attachToPaddle();
                return;
            }
        }
        this.hud?.setLives(this._lives);
    }

    private setGameplayInputEnabled(enabled: boolean) {
        if (this.inputController) this.inputController.inputEnabled = enabled;
        this.paddle?.setInputEnabled(enabled);
    }

    private onUiStart() {
        if (this._state !== GameStateId.MAIN_MENU) return;
        if (this._startInProgress) return;
        this._startInProgress = true;
        void this.runStartSequence();
    }

    private async runStartSequence() {
        this._lives = Math.max(0, Math.floor(this.startLives));
        this._tapToStartDismissed = false;
        // Готовим уровень и гасим ввод, пока анимации не завершатся
        this.setState(GameStateId.LEVEL_TRANSITION);

        // 1) Спрятать кнопку Start (не выключая всё меню — иначе fadeOutNodes внутри меню не будет видно)
        if (this.mainMenuUI) {
            await this.mainMenuUI.fadeOutStartButton(0.25);
        }

        // 2) Спрятать доп-ноды (например туториал/оверлеи/контейнеры меню), которые не должны оставаться после старта
        const fadeOut = this.filterValidSceneNodes(this.fadeOutNodes ?? []);
        await Promise.all(
            fadeOut.map(async (n) => {
                await Utils.animateFadeOut(n, 0.25);
                if (n.isValid) n.active = false;
            })
        );

        // 3) Теперь можно скрыть весь контейнер меню (если он ещё видим)
        if (this.mainMenuUI) {
            this.mainMenuUI.setVisible(false);
        }

        // 4) Показать нужные элементы через fade-in (пользователь мог поставить UIOpacity=0 заранее)
        const nodes = this.filterValidSceneNodes(this.fadeInNodes ?? []);

        // HUD тоже можно добавить сюда через инспектор, но на всякий случай делаем visible.
        this.hud?.setVisible(true);

        await Promise.all(nodes.map((n) => Utils.animateFadeIn(n, 0.25)));

        // 5) Теперь можно играть
        this.setState(GameStateId.READY_ON_PADDLE);
        this._startInProgress = false;
    }

    private setTapToStartVisible(visible: boolean, instant: boolean = false) {
        const n = this.tapToStartNode;
        if (!n || !n.isValid) return;
        if (instant) {
            n.active = visible;
            let op = n.getComponent(UIOpacity);
            if (!op) op = n.addComponent(UIOpacity);
            op.opacity = visible ? 255 : 0;
            return;
        }
        if (!visible) {
            void Utils.animateFadeOut(n, Math.max(0.05, this.tapToStartFadeOutDuration)).then(() => {
                if (n.isValid) n.active = false;
            });
        } else {
            n.active = true;
            void Utils.animateFadeIn(n, Math.max(0.05, this.tapToStartFadeOutDuration));
        }
    }

    private onDragX() {
        // Как только пользователь реально начинает "вести" платформу — подсказка уходит и больше не показывается в этой игре.
        if (this._tapToStartDismissed) return;
        if (this._state !== GameStateId.READY_ON_PADDLE && this._state !== GameStateId.PLAYING) return;

        this._tapToStartDismissed = true;
        this.setTapToStartVisible(false, false);
    }

    /** Ноды из инспектора могут ссылаться на уничтоженные объекты (напр. старый шар после смены primary). */
    private filterValidSceneNodes(nodes: (Node | null | undefined)[]): Node[] {
        return (nodes ?? []).filter((n): n is Node => !!n && n.isValid);
    }

    private getTransitionNodes(): Node[] {
        const a = this.filterValidSceneNodes(this.levelTransitionNodes ?? []);
        if (a.length > 0) return a;
        return this.filterValidSceneNodes(this.fadeInNodes ?? []);
    }

    private async fadeGameplayOut(duration: number) {
        const nodes = this.getTransitionNodes();
        await Promise.all(nodes.map((n) => Utils.animateFadeOut(n, duration)));
    }

    private async fadeGameplayIn(duration: number) {
        const nodes = this.getTransitionNodes();
        await Promise.all(nodes.map((n) => Utils.animateFadeIn(n, duration)));
    }

    private applyLevelRuntime(levelIndex: number) {
        const level = LevelCatalog.get(levelIndex);
        this.getGameplayBall()?.applyLevelBaseSpeed(level.baseBallSpeed);
        this.hud?.setTimeLeft(level.timeSeconds);
        this.levelTimer?.stopTimer();
    }

    private async runInterLevelWin() {
        this.autowireIfMissing();
        this.setGameplayInputEnabled(false);
        this.getGameplayBall()?.attachToPaddle();

        const d = Math.max(0.05, this.levelTransitionDuration);
        await this.fadeGameplayOut(d);

        // Рекорд фиксируем только после прохождения уровня (перед переходом на следующий)
        this.hud?.commitRecordAfterLevelWin();

        const currentIdx = this.levelManager?.currentLevelIndex ?? 1;
        const lastIdx = LevelCatalog.getLastIndex();
        if (currentIdx >= lastIdx) {
            await this.runFinalGameWin(d);
            this._interLevelInProgress = false;
            this.setState(GameStateId.GAME_WIN);
            return;
        }

        this.levelManager?.loadNext();

        const nextIdx = this.levelManager?.currentLevelIndex ?? 1;
        this.applyLevelRuntime(nextIdx);

        await this.fadeGameplayIn(d);

        this._interLevelInProgress = false;
        this.setState(GameStateId.READY_ON_PADDLE);
    }

    private collectFinalWinFadeInNodes(): Node[] {
        const nodes = this.filterValidSceneNodes(this.finalWinFadeInNodes ?? []);
        if (nodes.length > 0) return nodes;
        return this.filterValidSceneNodes([this.finalWinScreenNode]);
    }

    /**
     * Если ранее `fadeGameplayOut` погасил UI-контейнер(ы) на пути до финального экрана,
     * то child fade-in может не "показаться" из-за прозрачности родителя.
     * Поднимаем UIOpacity у родителей до 255 перед fade-in.
     */
    private ensureParentsOpacityVisible(nodes: Node[]) {
        for (const n of nodes) {
            let p = n.parent;
            while (p) {
                // Если родительская нода была изначально неактивной — потомки не отобразятся,
                // даже если opacity поднять.
                if (!p.active) p.active = true;
                const op = p.getComponent(UIOpacity);
                if (op && op.opacity <= 0.001) {
                    op.opacity = 255;
                }
                p = p.parent;
            }
        }
    }

    private ensureLevelTransitionNodesVisible() {
        const nodes = this.filterValidSceneNodes(this.levelTransitionNodes ?? []);
        if (nodes.length === 0) return;

        for (const n of nodes) {
            n.active = true;

            // `fadeGameplayOut()` уже мог уронить opacity до 0, поэтому поднимаем обратно.
            // Используем те же принципы, что и `Utils.animateFadeIn/Out`.
            if (!n.getComponent(UITransform)) {
                n.addComponent(UITransform);
            }

            let op = n.getComponent(UIOpacity);
            if (!op) {
                op = n.addComponent(UIOpacity);
            }
            op.opacity = 255;
        }
    }

    private async runFinalGameWin(duration: number) {
        const custom = this.finalWinTransitionDuration;
        const d = Math.max(0.05, custom > 0 ? custom : duration);
        const hideNodes = this.filterValidSceneNodes(this.finalWinFadeOutNodes ?? []);
        const showNodes = this.collectFinalWinFadeInNodes();

        await Promise.all(
            hideNodes.map(async (n) => {
                await Utils.animateFadeOut(n, d);
                if (n.isValid) n.active = false;
            })
        );

        // Перед включением финального экрана поднимаем прозрачность родителей,
        // чтобы child fade-in не был "съеден" opacity родителя.
        this.ensureParentsOpacityVisible(showNodes);

        for (const n of showNodes) {
            n.active = true;
        }
        await Promise.all(showNodes.map((n) => Utils.animateFadeIn(n, d)));

        // Финальная победа не делает `fadeGameplayIn()`, поэтому переходные ноды
        // (например StartBgContainerNode) могут остаться неактивными или с opacity=0.
        this.ensureLevelTransitionNodesVisible();
    }

    private async runInterLevelFail() {
        this.autowireIfMissing();
        this.setGameplayInputEnabled(false);
        this.getGameplayBall()?.attachToPaddle();

        const d = Math.max(0.05, this.levelTransitionDuration);
        await this.fadeGameplayOut(d);

        this.levelManager?.restartCurrent();

        const idx = this.levelManager?.currentLevelIndex ?? 1;
        this.applyLevelRuntime(idx);

        await this.fadeGameplayIn(d);

        this._interLevelInProgress = false;
        this.setState(GameStateId.READY_ON_PADDLE);
    }

    private collectFailFadeInNodes(): Node[] {
        const nodes = this.filterValidSceneNodes(this.failFadeInNodes ?? []);
        if (nodes.length > 0) return nodes;
        return this.filterValidSceneNodes([this.failScreenNode]);
    }

    private async runFailScreen() {
        this.autowireIfMissing();
        this.setGameplayInputEnabled(false);
        this.levelTimer?.stopTimer();
        this.getGameplayBall()?.attachToPaddle();

        const custom = this.failTransitionDuration;
        const d = Math.max(0.05, custom > 0 ? custom : this.levelTransitionDuration);
        const hideNodes = this.filterValidSceneNodes(this.failFadeOutNodes ?? []);
        const showNodes = this.collectFailFadeInNodes();

        await Promise.all(
            hideNodes.map(async (n) => {
                await Utils.animateFadeOut(n, d);
                if (n.isValid) n.active = false;
            })
        );

        for (const n of showNodes) {
            n.active = true;
        }
        await Promise.all(showNodes.map((n) => Utils.animateFadeIn(n, d)));
        this._failScreenShown = true;
    }

    private async onFailRestartPressed() {
        if (this._state !== GameStateId.LEVEL_FAIL) return;
        if (!this._interLevelInProgress || !this._failScreenShown) return;
        this._failScreenShown = false;

        // Рестарт после поражения = как новый старт по количеству шариков/жизней.
        this._lives = Math.max(0, Math.floor(this.startLives));
        this.hud?.setLives(this._lives);

        const custom = this.failTransitionDuration;
        const d = Math.max(0.05, custom > 0 ? custom : this.levelTransitionDuration);
        const showNodes = this.collectFailFadeInNodes();
        await Promise.all(
            showNodes.map(async (n) => {
                await Utils.animateFadeOut(n, d);
                if (n.isValid) n.active = false;
            })
        );

        await this.runInterLevelFail();
    }

    private onFirstTouch() {
        // В READY: первый touch запускает шар и переводит в PLAYING.
        if (this._state === GameStateId.READY_ON_PADDLE) {
            this.getGameplayBall()?.launch();
            this.setState(GameStateId.PLAYING);
            return;
        }
    }

    private onBallLost() {
        if (this._state !== GameStateId.PLAYING) return;

        this._lives = Math.max(0, this._lives - 1);
        this.hud?.setLives(this._lives);

        if (this._lives <= 0) {
            this.setState(GameStateId.LEVEL_FAIL);
        } else {
            this.setState(GameStateId.READY_ON_PADDLE);
        }
    }

    private onTimerExpired() {
        if (this._state !== GameStateId.PLAYING) return;
        this.setState(GameStateId.LEVEL_FAIL);
    }

    private onAllBricksBroken() {
        if (this._state !== GameStateId.PLAYING) return;
        if (this._interLevelInProgress) return;
        this.setState(GameStateId.LEVEL_WIN);
    }
}

