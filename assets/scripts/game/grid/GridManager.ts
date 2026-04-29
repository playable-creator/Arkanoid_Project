import { _decorator, Component, Node, Size, UITransform, Vec3 } from 'cc';
import { EventManager } from '../../EventManager';
import { GameEvents } from '../GameEvents';
import { LevelCatalog } from '../level/LevelCatalog';
import type { BlockId, LevelData, LevelGrid } from '../level/LevelTypes';
import { BlockFactory } from './BlockFactory';
const { ccclass, property } = _decorator;

@ccclass('GridManager')
export class GridManager extends Component {
    @property({ type: Node, tooltip: 'Родитель, куда складываем созданные блоки' })
    public gridRoot: Node | null = null;

    @property({ type: BlockFactory })
    public factory: BlockFactory | null = null;

    @property({ tooltip: 'Если true — cellWidth/cellHeight берутся из префаба (с учётом scale), а значения ниже используются как fallback' })
    public autoCellSizeFromPrefab: boolean = false;

    @property({ tooltip: 'Если задано (blue/red/.../stone/empty) — для авто-размера берётся именно этот префаб; иначе берётся первый id из сетки' })
    public cellSizeSampleBlockId: string = '';

    @property({ tooltip: 'Ширина блока (локальные единицы)' })
    public cellWidth: number = 78;

    @property({ tooltip: 'Высота блока (локальные единицы)' })
    public cellHeight: number = 34;

    @property({ tooltip: 'Отступ по X между блоками' })
    public gapX: number = 2;

    @property({ tooltip: 'Отступ по Y между блоками' })
    public gapY: number = 2;

    @property({ tooltip: 'Центрировать построенную сетку в gridRoot (рекомендуется включить)' })
    public centerInRoot: boolean = true;

    @property({ tooltip: 'Левый верхний угол сетки (локальная позиция относительно gridRoot). Используется только если centerInRoot=false' })
    public topLeft: Vec3 = new Vec3(-350, 520, 0);

    private _breakableLeft: number = 0;
    private _lastGridWidth: number = 0;
    private _lastGridHeight: number = 0;

    onLoad() {
        EventManager.on(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
        EventManager.on(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
    }

    onDestroy() {
        EventManager.off(GameEvents.LEVEL_LOADED, this.onLevelLoaded, this);
        EventManager.off(GameEvents.BRICK_BROKEN, this.onBrickBroken, this);
    }

    private onLevelLoaded(payload: { levelIndex: number; level?: LevelData }) {
        const data = payload.level ?? LevelCatalog.get(payload.levelIndex);
        this.buildFromLevel(data);
    }

    public buildFromLevel(level: LevelData) {
        this.clear();
        this.buildGrid(level.grid);
    }

    public clear() {
        this._breakableLeft = 0;
        const root = this.gridRoot;
        if (!root) return;
        root.removeAllChildren();

        // Сбрасываем размер контейнера
        this.applyGridSize(0, 0);
    }

    private buildGrid(grid: LevelGrid) {
        const root = this.gridRoot;
        const factory = this.factory;
        if (!root || !factory) return;

        if (this.autoCellSizeFromPrefab) {
            this.updateCellSizeFromPrefab(grid, root, factory);
        }

        const rows = grid.length;
        const cols = rows > 0 ? grid[0].length : 0;
        const stepX = this.cellWidth + this.gapX;
        const stepY = this.cellHeight + this.gapY;

        this.applyGridSize(rows, cols);

        const start = this.centerInRoot
            ? this.getCenteredStart(rows, cols)
            : { x: this.topLeft.x, y: this.topLeft.y, z: this.topLeft.z };

        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const id = grid[r][c];
                const node = factory.create(id, root);
                if (!node) continue;

                const x = start.x + c * stepX + this.cellWidth * 0.5;
                const y = start.y - r * stepY - this.cellHeight * 0.5;
                node.setPosition(new Vec3(x, y, start.z));

                if (id !== 'stone' && id !== 'empty') {
                    this._breakableLeft++;
                }
            }
        }
    }

    private updateCellSizeFromPrefab(grid: LevelGrid, root: Node, factory: BlockFactory) {
        const sample = this.cellSizeSampleBlockId.trim();
        if (sample && this.isBlockId(sample)) {
            const size = factory.measurePrefabSize(sample, root);
            if (size) {
                this.cellWidth = size.width;
                this.cellHeight = size.height;
                return;
            }
        }

        const ids = this.collectUniqueBlockIds(grid);
        for (const id of ids) {
            const size = factory.measurePrefabSize(id, root);
            if (!size) continue;
            this.cellWidth = size.width;
            this.cellHeight = size.height;
            return;
        }
    }

    private collectUniqueBlockIds(grid: LevelGrid): BlockId[] {
        const out: BlockId[] = [];
        const seen = new Set<string>();
        for (const row of grid) {
            for (const id of row) {
                if (seen.has(id)) continue;
                seen.add(id);
                out.push(id);
            }
        }
        return out;
    }

    private isBlockId(value: string): value is BlockId {
        return (
            value === 'blue' ||
            value === 'red' ||
            value === 'pink' ||
            value === 'yellow' ||
            value === 'green' ||
            value === 'orange' ||
            value === 'stone' ||
            value === 'empty'
        );
    }

    private applyGridSize(rows: number, cols: number) {
        const r = Math.max(0, Math.floor(rows));
        const c = Math.max(0, Math.floor(cols));

        const width = c <= 0 ? 0 : (c * this.cellWidth + (c - 1) * this.gapX);
        const height = r <= 0 ? 0 : (r * this.cellHeight + (r - 1) * this.gapY);

        this._lastGridWidth = width;
        this._lastGridHeight = height;

        // 1) Размер ноды, на которой висит GridManager (удобно для Widget/отладки)
        const uiSelf = this.node.getComponent(UITransform);
        if (uiSelf) {
            uiSelf.setContentSize(new Size(width, height));
        }

        // 2) Размер самого gridRoot (если есть UITransform) — чтобы центрирование было предсказуемым
        const root = this.gridRoot;
        const uiRoot = root ? root.getComponent(UITransform) : null;
        if (uiRoot) {
            uiRoot.setContentSize(new Size(width, height));
            // Под центрирование удобно держать anchor по центру.
            uiRoot.anchorPoint = new Vec3(0.5, 0.5, 0) as any;
        }
    }

    private getCenteredStart(rows: number, cols: number): { x: number; y: number; z: number } {
        const r = Math.max(0, Math.floor(rows));
        const c = Math.max(0, Math.floor(cols));
        const width = c <= 0 ? this._lastGridWidth : (c * this.cellWidth + (c - 1) * this.gapX);
        const height = r <= 0 ? this._lastGridHeight : (r * this.cellHeight + (r - 1) * this.gapY);

        // top-left относительно центра gridRoot
        return {
            x: -width * 0.5,
            y: height * 0.5,
            z: 0,
        };
    }

    private onBrickBroken() {
        this._breakableLeft = Math.max(0, this._breakableLeft - 1);
        if (this._breakableLeft <= 0) {
            EventManager.emit(GameEvents.BRICKS_ALL_BROKEN);
        }
    }
}

