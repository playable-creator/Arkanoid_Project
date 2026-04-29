import {
  _decorator,
  Component,
  Node,
  Sprite,
  SpriteFrame,
  UITransform,
  UIOpacity,
  Vec3,
  view,
  math,
} from 'cc';
import { EventManager } from './EventManager';
import { GameEvents } from './game/GameEvents';
import { Utils } from './Utils';

const { ccclass, property } = _decorator;

type ConfettiPiece = {
  node: Node;

  vel: Vec3;            // px/sec
  age: number;          // sec
  life: number;         // sec

  rotVel: number;       // deg/sec (base)
  baseRot: number;      // deg
  flutterPhase: number; // rad
  flutterFreq: number;  // rad/sec
  flutterAmp: number;   // deg

  swayPhase: number;    // rad
  swayFreq: number;     // rad/sec
  swayAmp: number;      // px
  windAmp: number;      // px/sec (добавка к vx)

  startScale: number;
  endScale: number;
};

@ccclass('ConfettiManager')
export class ConfettiManager extends Component {

  @property({ type: [SpriteFrame], tooltip: 'Твои картинки конфетти (SpriteFrame). Минимум 1.' })
  public confettiFrames: SpriteFrame[] = [];

  @property({ tooltip: 'Сколько конфетти в секунду спавнить сверху (дождь)' })
  public ratePerSecond: number = 22;

  @property({ tooltip: 'Начальная скорость вниз (min)' })
  public fallSpeedMin: number = 520;

  @property({ tooltip: 'Начальная скорость вниз (max)' })
  public fallSpeedMax: number = 920;

  @property({ tooltip: 'Начальный дрейф по X (min, px/sec)' })
  public driftXMin: number = -120;

  @property({ tooltip: 'Начальный дрейф по X (max, px/sec)' })
  public driftXMax: number = 120;

  @property({ tooltip: 'Гравитация вниз (px/sec^2)' })
  public gravity: number = 820;

  @property({ tooltip: 'Сопротивление воздуха (0..1). Ближе к 1 = сильнее тормозится' })
  public drag: number = 0.015;

  @property({ tooltip: 'Время жизни (сек) min' })
  public lifeMin: number = 2.2;

  @property({ tooltip: 'Время жизни (сек) max' })
  public lifeMax: number = 3.4;

  @property({ tooltip: 'Начальный масштаб min' })
  public scaleMin: number = 0.45;

  @property({ tooltip: 'Начальный масштаб max' })
  public scaleMax: number = 0.9;

  @property({ tooltip: 'Размер пула (переиспользование нод)' })
  public poolSize: number = 200;

  @property({ tooltip: 'Запас по высоте для спавна выше экрана (px)' })
  public spawnAboveMin: number = 40;

  @property({ tooltip: 'Запас по высоте для спавна выше экрана (px)' })
  public spawnAboveMax: number = 220;

  // ===== Реалистичная “бумажка” =====
  @property({ tooltip: 'Амплитуда качания по X (px) min' })
  public swayAmpMin: number = 22;

  @property({ tooltip: 'Амплитуда качания по X (px) max' })
  public swayAmpMax: number = 90;

  @property({ tooltip: 'Частота качания (Hz-ish) min' })
  public swayHzMin: number = 0.6;

  @property({ tooltip: 'Частота качания (Hz-ish) max' })
  public swayHzMax: number = 1.6;

  @property({ tooltip: 'Сила “ветра” (добавка к vx, px/sec) min' })
  public windAmpMin: number = 12;

  @property({ tooltip: 'Сила “ветра” (добавка к vx, px/sec) max' })
  public windAmpMax: number = 55;

  @property({ tooltip: 'Амплитуда flutter-вращения (град) min' })
  public flutterAmpMin: number = 10;

  @property({ tooltip: 'Амплитуда flutter-вращения (град) max' })
  public flutterAmpMax: number = 35;

  @property({ tooltip: 'Частота flutter (Hz-ish) min' })
  public flutterHzMin: number = 1.8;

  @property({ tooltip: 'Частота flutter (Hz-ish) max' })
  public flutterHzMax: number = 4.2;

  @property({ tooltip: 'Сдвиг по Z (для UI обычно 0)' })
  public z: number = 0;

  private _pieces: ConfettiPiece[] = [];
  private _pool: Node[] = [];

  private _rainEnabled: boolean = false;
  private _acc: number = 0;

  start() {
    this.warmupPool(this.poolSize);

    EventManager.on('confettiRainStart', this.startRain, this);
    EventManager.on('confettiRainStop', this.stopRain, this);
    //EventManager.on('confettiRainBurst', this.burstOnce, this);

    EventManager.on('clipperComplete', this.onClipperComplete, this);
    EventManager.on(GameEvents.BRICKS_ALL_BROKEN, this.onLevelWin, this);
    EventManager.on(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
  }

  onDestroy() {
    EventManager.off('confettiRainStart', this.startRain, this);
    EventManager.off('confettiRainStop', this.stopRain, this);
    //EventManager.off('confettiRainBurst', this.burstOnce, this);
    EventManager.off(GameEvents.BRICKS_ALL_BROKEN, this.onLevelWin, this);
    EventManager.off(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
  }

  private async onClipperComplete(){

    await Utils.wait(500);

    EventManager.emit('confettiRainStart');

    //await Utils.wait(5000);

    //EventManager.emit('confettiRainStop');

  }

  private onLevelWin() {
    // Победа уровня: залп + запуск "дождя"
    //this.burstOnce(80);
    this.startRain();
  }

  private onLevelLoaded() {
    // Новый уровень: гасим текущий дождь конфетти
    this.stopRain();
  }

  // ===== API =====

  public startRain() {
    this._rainEnabled = true;
  }

  public stopRain() {
    this._rainEnabled = false;
    this._acc = 0;
  }

  /** Однократный залп сверху по всей ширине */
  public burstOnce(count: number = 60) {
    this.spawnTop(count);
  }

  update(dt: number) {
    if (this._rainEnabled && this.confettiFrames.length > 0) {
      this._acc += this.ratePerSecond * dt;
      while (this._acc >= 1) {
        this._acc -= 1;
        this.spawnTop(1);
      }
    }

    if (this._pieces.length === 0) return;

    const vis = view.getVisibleSize();
    const halfW = vis.width * 0.5;
    const halfH = vis.height * 0.5;

    for (let i = this._pieces.length - 1; i >= 0; i--) {
      const p = this._pieces[i];
      const n = p.node;

      if (!n || !n.isValid) {
        this._pieces.splice(i, 1);
        continue;
      }

      p.age += dt;
      const t01 = Math.min(1, p.age / p.life);

      // drag + gravity
      p.vel.x *= (1 - this.drag);
      p.vel.y *= (1 - this.drag);
      p.vel.y -= this.gravity * dt;

      // Sway / Wind (как бумажка)
      // частоты в Hz -> rad/sec
      p.swayPhase += dt * p.swayFreq;
      const swayX = Math.sin(p.swayPhase) * p.swayAmp;       // px
      const windVX = Math.sin(p.swayPhase * 0.85) * p.windAmp; // px/sec

      // Flutter rotation
      p.flutterPhase += dt * p.flutterFreq;
      const flutterRot = Math.sin(p.flutterPhase) * p.flutterAmp;

      // Позиция: физика + "свай" (как отклонение от траектории)
      const pos = n.position;
      n.setPosition(
        pos.x + (p.vel.x + windVX) * dt + swayX * dt, // sway как мягкий “дрейф”
        pos.y + p.vel.y * dt,
        this.z
      );

      // Вращение: базовое + flutter + небольшая инерция от vx
      const vxInfluence = math.clamp((p.vel.x / 400) * 12, -18, 18);
      const rotZ = p.baseRot + flutterRot + vxInfluence + (p.rotVel * p.age);
      n.setRotationFromEuler(0, 0, rotZ);

      // Scale lerp
      const sc = math.lerp(p.startScale, p.endScale, t01);
      n.setScale(sc, sc, 1);

      // Fade out под конец
      const op = n.getComponent(UIOpacity)!;
      if (t01 > 0.7) {
        const fadeT = (t01 - 0.7) / 0.3;
        op.opacity = Math.floor(255 * (1 - fadeT));
      }

      // kill если улетело
      const out =
        p.age >= p.life ||
        n.position.y < -halfH - 400 ||
        n.position.x < -halfW - 500 ||
        n.position.x > halfW + 500;

      if (out) this.recycle(i);
    }
  }

  // ===== Spawn сверху по всей ширине =====

  private spawnTop(count: number) {
    if (!this.confettiFrames || this.confettiFrames.length === 0) return;

    const vis = view.getVisibleSize();
    const halfW = vis.width * 0.5;
    const halfH = vis.height * 0.5;

    for (let i = 0; i < count; i++) {
      const n = this.makePieceNode();

      // X по всей ширине экрана
      const x = math.randomRange(-halfW, halfW);

      // Y чуть выше экрана (рандомный запас)
      const y = halfH + math.randomRange(this.spawnAboveMin, this.spawnAboveMax);

      n.setPosition(x, y, this.z);

      // скорости: вниз + небольшой drift
      const vx = math.randomRange(this.driftXMin, this.driftXMax);
      const vy = -math.randomRange(this.fallSpeedMin, this.fallSpeedMax);

      // “бумажность”
      const swayAmp = math.randomRange(this.swayAmpMin, this.swayAmpMax);
      const swayHz = math.randomRange(this.swayHzMin, this.swayHzMax);
      const swayFreq = swayHz * Math.PI * 2;

      const flutterAmp = math.randomRange(this.flutterAmpMin, this.flutterAmpMax);
      const flutterHz = math.randomRange(this.flutterHzMin, this.flutterHzMax);
      const flutterFreq = flutterHz * Math.PI * 2;

      const windAmp = math.randomRange(this.windAmpMin, this.windAmpMax);

      const life = math.randomRange(this.lifeMin, this.lifeMax);

      const startScale = n.scale.x;
      const endScale = startScale * math.randomRange(0.85, 1.05);

      const rotVel = math.randomRange(-40, 40); // base drift rot per sec (мягко)
      const baseRot = math.randomRange(-180, 180);

      const piece: ConfettiPiece = {
        node: n,
        vel: new Vec3(vx, vy, 0),
        age: 0,
        life,
        rotVel,
        baseRot,
        flutterPhase: math.randomRange(0, Math.PI * 2),
        flutterFreq,
        flutterAmp,
        swayPhase: math.randomRange(0, Math.PI * 2),
        swayFreq,
        swayAmp,
        windAmp,
        startScale,
        endScale,
      };

      this._pieces.push(piece);
    }
  }

  // ===== Node/pool =====

  private makePieceNode(): Node {
    const n = this.getFromPool();
    n.setParent(this.node);
    n.active = true;

    const sprite = n.getComponent(Sprite)!;
    sprite.spriteFrame = this.confettiFrames[math.randomRangeInt(0, this.confettiFrames.length)];

    const op = n.getComponent(UIOpacity)!;
    op.opacity = 255;

    const startScale = math.randomRange(this.scaleMin, this.scaleMax);
    n.setScale(startScale, startScale, 1);

    return n;
  }

  private warmupPool(count: number) {
    for (let i = 0; i < count; i++) {
      this._pool.push(this.createPieceNode());
    }
  }

  private getFromPool(): Node {
    return this._pool.pop() ?? this.createPieceNode();
  }

  private recycle(pieceIndex: number) {
    const p = this._pieces[pieceIndex];
    const n = p.node;

    this._pieces.splice(pieceIndex, 1);

    if (!n || !n.isValid) return;

    n.active = false;
    n.removeFromParent();
    this._pool.push(n);
  }

  private createPieceNode(): Node {
    const n = new Node('Confetti');
    n.addComponent(UITransform);

    const sprite = n.addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.TRIMMED;

    n.addComponent(UIOpacity);
    return n;
  }
}