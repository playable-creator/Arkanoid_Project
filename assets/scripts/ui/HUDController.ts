import { _decorator, Component, Label, Node, UIOpacity, UITransform, Vec3, tween, Color, Font, Prefab, instantiate, Animation } from 'cc';
import { EventManager } from '../EventManager';
import { GameEvents } from '../game/GameEvents';
import { GameSettings } from '../game/settings/GameSettings';
import { RecordStore } from '../game/settings/RecordStore';
import type { BlockId } from '../game/level/LevelTypes';
import { AnimationManager } from '../AnimationManager';
const { ccclass, property } = _decorator;

@ccclass('HUDController')
export class HUDController extends Component {
    @property({ type: Node })
    public root: Node | null = null;

    @property({ type: Label })
    public timerLabel: Label | null = null;

    @property({ type: Label })
    public scoreLabel: Label | null = null;

    @property({ type: Label })
    public livesLabel: Label | null = null;

    @property({ type: Node, tooltip: 'Кнопка звука в HUD (если есть). Можно не назначать.' })
    public soundButtonNode: Node | null = null;

    @property({ tooltip: 'Насколько далеко всплывающая подпись очков поднимается вверх (local-позиции) ' })
    public floatingScoreRise: number = 35;

    @property({ tooltip: 'Сколько секунд живёт всплывающая подпись очков' })
    public floatingScoreDurationSec: number = 0.6;

    @property({ type: Node, tooltip: 'Родитель для плавающих подписей очков (чтобы были выше грида). Если не задан — берём Canvas.' })
    public floatingScoreParentNode: Node | null = null;

    @property({ tooltip: 'Scale для label плавающих очков (+N)' })
    public floatingScoreLabelScale: number = 1;

    @property({ type: Font, tooltip: 'Кастомный шрифт для плавающих очков (+N) (если не задан — берётся из scoreLabel)' })
    public floatingScoreFont: Font | null = null;

    @property({ type: Prefab, tooltip: 'FX-префаб, который появляется при разрушении блока (анимация). Опционально.' })
    public brickBreakFxPrefab: Prefab | null = null;

    @property({ type: Node, tooltip: 'Родитель для FX при разрушении блока. Если не задан — берём floatingScoreParentNode/Canvas.' })
    public brickBreakFxParentNode: Node | null = null;

    @property({ tooltip: 'Scale для FX при разрушении блока' })
    public brickBreakFxScale: number = 1;

    @property({ tooltip: 'Имя клипа анимации FX (если пусто — проигрывается defaultClip)' })
    public brickBreakFxClipName: string = '';

    @property({ tooltip: 'Фолбэк-таймаут удаления FX (сек), если FINISHED не пришёл' })
    public brickBreakFxAutoDestroySec: number = 1.2;

    private _score: number = 0;
    private _record: number = 0;
    private _lives: number = 3;
    private _timeLeft: number = 0;

    onLoad() {
        EventManager.on(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundChanged, this);
        EventManager.on(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.on(GameEvents.TIMER_TICK, this.onTimerTick, this);

    }

    start() {
        this.setVisible(false);
        // Не перезаписываем значения, которые могли быть выставлены StateMachine до start().
        // Просто отрисовываем текущее состояние.
        this.renderAll();
        this.onSoundChanged(GameSettings.getSoundEnabled());
    }

    onDestroy() {
        EventManager.off(GameEvents.SETTINGS_SOUND_CHANGED, this.onSoundChanged, this);
        EventManager.off(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
        EventManager.off(GameEvents.TIMER_TICK, this.onTimerTick, this);
    }

    public setVisible(visible: boolean) {
        const n = this.root ?? this.node;
        n.active = visible;
    }

    public setScore(score: number) {
        this._score = Math.max(0, Math.floor(score));
        if (this.scoreLabel) this.scoreLabel.string = String(this._score);
    }

    public setLives(lives: number) {
        this._lives = Math.max(0, Math.floor(lives));
        if (this.livesLabel) this.livesLabel.string = `x ${this._lives}`;
    }

    public setTimeLeft(seconds: number) {
        this._timeLeft = Math.max(0, Math.floor(seconds));
        if (this.timerLabel) this.timerLabel.string = this.formatTime(this._timeLeft);
    }

    /**
     * Отображение текущего бонуса.
     * В некоторых сборках `bonusLabel` может быть удалён из инспектора/класса,
     * поэтому работаем через безопасный доступ.
     */
    public setBonusText(text: string) {
        const lb = (this as any).bonusLabel as Label | null | undefined;
        if (!lb) return;
        lb.string = text ?? '';
    }

    /**
     * Вызывать после победы уровня: рекорд обновляется только здесь.
     * `recordLabel` может быть удалён/не назначен, поэтому обновляем его только если он есть.
     */
    public commitRecordAfterLevelWin() {
        const best = RecordStore.getHighScore();
        if (this._score <= best) return;

        const next = RecordStore.setHighScore(this._score);
        this._record = next;

        const rl = (this as any).recordLabel as Label | null | undefined;
        if (rl) rl.string = String(this._record);
    }

    /**
     * Вызывать после победы уровня: рекорд обновляется только здесь.
     */

    private renderAll() {
        if (this.scoreLabel) this.scoreLabel.string = String(this._score);
        if (this.livesLabel) this.livesLabel.string = `x ${this._lives}`;
        if (this.timerLabel) this.timerLabel.string = this.formatTime(this._timeLeft);
    }

    private formatTime(totalSeconds: number): string {
        const m = Math.floor(totalSeconds / 60);
        const s = totalSeconds % 60;
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    private onSoundChanged(enabled: boolean) {
        // Визуальное состояние кнопки можно будет подключить позже (спрайт/иконка).
        // Сейчас просто держим событие и точку входа.
        void enabled;
    }

    private onBrickBroken(payload?: { score?: number; blockId?: BlockId; worldX?: number; worldY?: number; worldZ?: number }) {
        const add = Math.max(0, Math.floor(payload?.score ?? 0));
        if (add <= 0) return;

        this.setScore(this._score + add);
        this.spawnBrickBreakFx(payload);
        this.spawnFloatingScore(payload, add);
    }

    private spawnBrickBreakFx(payload: { worldX?: number; worldY?: number; worldZ?: number }) {
        if (!this.brickBreakFxPrefab) return;

        const parent =
            this.brickBreakFxParentNode ??
            this.floatingScoreParentNode ??
            this.node?.scene?.getChildByName?.('Canvas') ??
            this.root ??
            this.node;
        if (!parent?.isValid) return;

        let uiRoot = parent.getComponent(UITransform);
        if (!uiRoot) uiRoot = parent.addComponent(UITransform);

        const wx = Number(payload?.worldX ?? 0);
        const wy = Number(payload?.worldY ?? 0);
        const wz = Number(payload?.worldZ ?? 0);
        const localPos = uiRoot.convertToNodeSpaceAR(new Vec3(wx, wy, wz));

        const fxNode = instantiate(this.brickBreakFxPrefab);
        fxNode.parent = parent;
        fxNode.active = true;
        fxNode.setPosition(new Vec3(localPos.x, localPos.y, 0));
        fxNode.setScale(this.brickBreakFxScale, this.brickBreakFxScale, 1);

        // На самый верх рендера.
        if (fxNode.parent?.children?.length) {
            fxNode.setSiblingIndex(fxNode.parent.children.length - 1);
        }

        const anim = fxNode.getComponent(Animation) ?? fxNode.getComponentInChildren(Animation);
        const clipName = this.brickBreakFxClipName?.trim() || undefined;

        // Авто-удаление: либо по FINISHED, либо по таймеру.
        let destroyed = false;
        const destroyFx = () => {
            if (destroyed) return;
            destroyed = true;
            if (fxNode.isValid) fxNode.destroy();
        };

        if (anim) {
            const listener = () => {
                anim.off(Animation.EventType.FINISHED, listener);
                destroyFx();
            };
            anim.on(Animation.EventType.FINISHED, listener);
            AnimationManager.play(anim, clipName);
        } else {
            // Если анимации нет — просто покажем FX и уберём по таймеру.
            // (Чтобы не падать, если пользователь дал не тот префаб)
        }

        const fallbackSec = Math.max(0.05, this.brickBreakFxAutoDestroySec);
        setTimeout(() => destroyFx(), fallbackSec * 1000);
    }

    private spawnFloatingScore(
        payload: { blockId?: BlockId; worldX?: number; worldY?: number; worldZ?: number },
        points: number,
    ) {
        const candidateParent =
            this.floatingScoreParentNode ??
            this.node?.scene?.getChildByName?.('Canvas') ??
            this.root ??
            this.node;
        if (!candidateParent?.isValid) return;

        const wx = Number(payload?.worldX ?? 0);
        const wy = Number(payload?.worldY ?? 0);
        const wz = Number(payload?.worldZ ?? 0);

        // Для UI преобразуем world->local через UITransform.
        let uiRoot = candidateParent.getComponent(UITransform);
        if (!uiRoot) uiRoot = candidateParent.addComponent(UITransform);

        const localPos = uiRoot.convertToNodeSpaceAR(new Vec3(wx, wy, wz));

        const n = new Node('FloatingScore');
        n.parent = candidateParent;
        n.setPosition(new Vec3(localPos.x, localPos.y, 0));
        n.setScale(this.floatingScoreLabelScale, this.floatingScoreLabelScale, 1);

        // UI-ноде для Label нужны UITransform/UIOpacity.
        n.addComponent(UITransform);
        const op = n.addComponent(UIOpacity);
        op.opacity = 255;

        const lb = n.addComponent(Label);
        lb.string = `+${points}`;
        lb.color = this.getBlockScoreColor(payload?.blockId);

        // Поднимаем на самый верх рендера среди детей Canvas/parent.
        if (n.parent && n.parent.children && n.parent.children.length > 0) {
            n.setSiblingIndex(n.parent.children.length - 1);
        }

        // Копируем базовые параметры из scoreLabel, если он задан (шрифт/размер).
        if (this.scoreLabel) {
            const tpl = this.scoreLabel as any;
            const dst = lb as any;
            dst.font = tpl.font ?? dst.font;
            dst.fontSize = tpl.fontSize ?? dst.fontSize;
            dst.lineHeight = tpl.lineHeight ?? dst.lineHeight;
            dst.overflow = tpl.overflow ?? dst.overflow;
            // Цвет оставляем тем, что подобран под blockId (lb.color уже выставлен выше)
        }

        // Если пользователь назначил шрифт — перекрываем то, что могло скопироваться из scoreLabel.
        if (this.floatingScoreFont) {
            lb.font = this.floatingScoreFont;
        }

        const dur = Math.max(0.05, this.floatingScoreDurationSec);
        const rise = this.floatingScoreRise;

        const startPos = n.position.clone();
        tween(n).to(dur, { position: new Vec3(startPos.x, startPos.y + rise, startPos.z) }).start();
        tween(op)
            .to(dur, { opacity: 0 })
            .call(() => {
                if (n.isValid) n.destroy();
            })
            .start();
    }

    private getBlockScoreColor(blockId?: BlockId): Color {
        // Ориентируемся на "цвет кирпича". Точные значения зависят от твоих ассетов,
        // поэтому здесь базовые, но визуально различимые.
        switch (blockId) {
            case 'blue':
                return new Color(60, 150, 255, 255);
            case 'green':
                return new Color(60, 210, 60, 255);
            case 'orange':
                return new Color(255, 150, 50, 255);
            case 'pink':
                return new Color(255, 90, 200, 255);
            case 'red':
                return new Color(255, 70, 70, 255);
            case 'yellow':
                return new Color(255, 220, 70, 255);
            default:
                return new Color(255, 255, 255, 255);
        }
    }

    private onTimerTick(payload?: { secondsLeft?: number }) {
        const s = Math.max(0, Math.floor(payload?.secondsLeft ?? 0));
        this.setTimeLeft(s);
    }
}

