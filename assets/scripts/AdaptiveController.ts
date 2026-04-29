import { _decorator, Camera, CCFloat, Component, Game, game, Node, Vec2, Vec3, tween, log, director, input, Input, EventKeyboard, KeyCode, view } from 'cc';
import { LayoutMode, LayoutModeHelper } from './LayoutModeHelper';
import { EventManager } from './EventManager';
const { ccclass, property } = _decorator;

@ccclass('AdaptiveController')
export class AdaptiveController extends Component {
    private static _instance: AdaptiveController = null;
    @property({ type: [Node] })
    portrait: Node[] = [];
    @property({ type: [Node] })
    landscape: Node[] = [];
    // Cameras to adapt (set in the Inspector)
    @property({ type: [Camera] })
    cameras: Camera[] = [];
    // Ortho heights for each orientation (configure in the Inspector)
    @property({ type: CCFloat })
    portraitOrthoHeight: number = 960;
    @property({ type: CCFloat })
    landscapeOrthoHeight: number = 540;
    public isPortrait: boolean = false;

    @property({ type: CCFloat, tooltip: 'Макс aspect (width/height) для Wide Portrait' })
    widePortraitMaxAspect: number = 1.33;

    @property({ tooltip: 'Логировать режим экрана на старте и при ресайзе' })
    debugLogScreenMode: boolean = true;

    @property({ type: CCFloat, tooltip: 'Zoom step per key press' })
    zoomStep: number = 20;

    @property({ type: CCFloat, tooltip: 'Min orthoHeight for zoom' })
    minOrthoHeight: number = 200;

    @property({ type: CCFloat, tooltip: 'Max orthoHeight for zoom' })
    maxOrthoHeight: number = 2000;

    onLoad() {
        AdaptiveController._instance = this;
        document.body.onresize = () => { this.reload(); };
        document.body.addEventListener("canvas-resize", this.reload.bind(this));
        window.onresize = () => { this.reload(); };

        // Listen for zoom keys
        input.on(Input.EventType.KEY_DOWN, this.onZoomKeyDown, this);
    }
    reload() {
        director.loadScene("scene");
    }
    protected start(): void {
        this.makeResponsive();
        this.logScreenMode('start');
    }
    protected update(dt: number): void {
        // Проверка на изменение ориентации
        const isPortrait = LayoutModeHelper.isPortraitLike(LayoutModeHelper.getMode(this.widePortraitMaxAspect));
        if (this.isPortrait !== isPortrait) {
            this.makeResponsive();
        }
    }
    makeResponsive() {
        this.scheduleOnce(() => {
            const isPortrait = LayoutModeHelper.isPortraitLike(LayoutModeHelper.getMode(this.widePortraitMaxAspect));

            this.isPortrait = isPortrait;
            this.logScreenMode('resize');
            EventManager.emit('orientation-changed', isPortrait ? 'portrait' : 'horizontal', LayoutModeHelper.getMode(this.widePortraitMaxAspect));

            // Update cameras' orthoHeight from inspector list
            const targetHeight = isPortrait ? this.portraitOrthoHeight : this.landscapeOrthoHeight;
            this.cameras.forEach((cam, idx) => {
                if (!cam) {
                    log(`Camera is null at index ${idx} in cameras array`);
                    return;
                }
                cam.orthoHeight = targetHeight;
            });

            this.node.emit('resize');
            this.portrait.forEach(element => {
                if (!element) {
                    log("Element is null in portrait array");
                    return; // Пропустить итерацию, если элемент null
                }
                element.active = isPortrait;
                element.updateWorldTransform(); // Ensure the node's world transform is updated
            });
            this.landscape.forEach(element => {
                if (!element) {
                    log("Element is null in landscape array");
                    return; // Пропустить итерацию, если элемент null
                }
                element.active = !isPortrait;
                element.updateWorldTransform(); // Ensure the node's world transform is updated
            });
        }, 0.01); // Задержка для корректной работы с адаптивностью

    }

    private logScreenMode(source: 'start' | 'resize') {
        if (!this.debugLogScreenMode) {
            return;
        }

        const size = view.getVisibleSize();
        const width = Math.max(1, size.width);
        const height = Math.max(1, size.height);
        const aspect = width / height;
        const mode = LayoutModeHelper.getMode(this.widePortraitMaxAspect);
        const orientation = LayoutModeHelper.isPortraitLike(mode) ? 'portrait' : 'horizontal';
        const screenType = this.getScreenTypeLabel(mode);

        log(
            `[AdaptiveController][${source}] screenType=${screenType}, orientation=${orientation}, ` +
            `mode=${mode}, size=${Math.round(width)}x${Math.round(height)}, aspect=${aspect.toFixed(3)}`
        );
    }

    private getScreenTypeLabel(mode: LayoutMode): string {
        if (mode === LayoutMode.WIDE_PORTRAIT) {
            return 'wide-portrait';
        }
        if (mode === LayoutMode.HORIZONTAL) {
            return 'horizontal';
        }
        return 'portrait';
    }

    // Handle zoom key presses
    private onZoomKeyDown(event: EventKeyboard) {
        switch (event.keyCode) {
            case KeyCode.KEY_W: // '+' key
                this.adjustZoom(-1);
                break;
            case KeyCode.KEY_S: // '-' key
                this.adjustZoom(1);
                break;
            default:
                return;
        }
    }

    // Adjust camera orthographic height for zoom
    private adjustZoom(direction: number) {
        this.cameras.forEach((cam, idx) => {
            if (!cam) return;
            let newHeight = cam.orthoHeight + direction * this.zoomStep;
            log(`Camera ${idx} zoom adjusted: ${cam.orthoHeight} -> ${newHeight}`);
            newHeight = Math.min(Math.max(newHeight, this.minOrthoHeight), this.maxOrthoHeight);
            cam.orthoHeight = newHeight;
        });
    }

    // Clean up listeners
    onDestroy() {
        input.off(Input.EventType.KEY_DOWN, this.onZoomKeyDown, this);
        // ...existing cleanup if needed...
    }

    public static get instance(): AdaptiveController {
        return AdaptiveController._instance;
    }

    /**
     * Shake all configured cameras for a duration with given magnitude.
     * @param duration seconds to shake
     * @param magnitude maximum offset in pixels
     */
    public shakeAllCameras(duration: number = 0.5, magnitude: number = 5) {
        this.cameras.forEach(cam => {
            if (cam && cam.node) {
                this.shakeCamera(cam.node, duration, magnitude);
            }
        });
    }

    /**
     * Apply shake effect to a node by random jitter and restore.
     */
    private shakeCamera(node: Node, duration: number, magnitude: number) {
        const originalPos = node.position.clone();
        let elapsed = 0;
        const interval = 0.02;
        const shakeFunc = () => {
            const offsetX = (Math.random() * 2 - 1) * magnitude;
            const offsetY = (Math.random() * 2 - 1) * magnitude;
            node.setPosition(originalPos.x + offsetX, originalPos.y + offsetY, originalPos.z);
            elapsed += interval;
            if (elapsed >= duration) {
                this.unschedule(shakeFunc);
                node.setPosition(originalPos);
            }
        };
        this.schedule(shakeFunc, interval);
    }
}


