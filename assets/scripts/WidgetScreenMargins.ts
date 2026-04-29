import { _decorator, CCFloat, Component, Node, UITransform, view, Widget } from 'cc';
import { AdaptiveController } from './AdaptiveController';
import { LayoutMode, LayoutModeHelper } from './LayoutModeHelper';
const { ccclass, property } = _decorator;

/**
 * Вешается на ноду с Widget (счёт сверху, надпись снизу и т.д.). Отступы в долях от размера экрана
 * отдельно для portrait и horizontal. Включает только те стороны выравнивания, для которых задан ratio > 0,
 * чтобы нода не растягивалась и не пропадала при перевороте. Для верхнего спрайта задай только Top ratio, для нижнего — только Bottom.
 */
@ccclass('WidgetScreenMargins')
export class WidgetScreenMargins extends Component {

    @property({
        type: Node,
        tooltip:
            'Если задано — все ratio/смещения считаются от реальных размеров этой ноды: UITransform.(width,height) * |scale.(x,y)|. Если не задано — используется размер экрана как раньше.'
    })
    marginsReferenceNode: Node | null = null;

    @property({ type: CCFloat, tooltip: 'Portrait: доля высоты экрана для top' })
    portraitTopRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: доля высоты экрана для top' })
    horizontalTopRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: доля высоты экрана для bottom' })
    portraitBottomRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: доля высоты экрана для bottom' })
    horizontalBottomRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: доля ширины экрана для left' })
    portraitLeftRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: доля ширины экрана для left' })
    horizontalLeftRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: доля ширины экрана для right' })
    portraitRightRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: доля ширины экрана для right' })
    horizontalRightRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: горизонтальный центр; 0 = выкл, иначе смещение от центра (доля ширины)' })
    portraitHorizontalCenter: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: горизонтальный центр; 0 = выкл, иначе смещение от центра (доля ширины)' })
    horizontalHorizontalCenter: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: вертикальный центр; 0 = выкл, иначе смещение от центра (доля высоты)' })
    portraitVerticalCenter: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: вертикальный центр; 0 = выкл, иначе смещение от центра (доля высоты)' })
    horizontalVerticalCenter: number = 0;

    @property({ type: CCFloat, tooltip: 'Wide Portrait: доля высоты экрана для top' })
    widePortraitTopRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: доля высоты экрана для bottom' })
    widePortraitBottomRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: доля ширины экрана для left' })
    widePortraitLeftRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: доля ширины экрана для right' })
    widePortraitRightRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: горизонтальный центр; 0 = выкл, иначе смещение от центра (доля ширины)' })
    widePortraitHorizontalCenter: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: вертикальный центр; 0 = выкл, иначе смещение от центра (доля высоты)' })
    widePortraitVerticalCenter: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: horizontal stretch (доля ширины экрана, 0..1, 0=выкл)' })
    portraitHorizontalStretchByScreenWidth: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: horizontal stretch (доля ширины экрана, 0..1, 0=выкл)' })
    horizontalHorizontalStretchByScreenWidth: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: horizontal stretch (доля ширины экрана, 0..1, 0=выкл)' })
    widePortraitHorizontalStretchByScreenWidth: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: left margin при horizontal stretch (доля ширины экрана)' })
    portraitStretchLeftRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Portrait: right margin при horizontal stretch (доля ширины экрана)' })
    portraitStretchRightRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: left margin при horizontal stretch (доля ширины экрана)' })
    horizontalStretchLeftRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: right margin при horizontal stretch (доля ширины экрана)' })
    horizontalStretchRightRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: left margin при horizontal stretch (доля ширины экрана)' })
    widePortraitStretchLeftRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: right margin при horizontal stretch (доля ширины экрана)' })
    widePortraitStretchRightRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: vertical stretch (доля высоты экрана, 0..1, 0=выкл)' })
    portraitVerticalStretchByScreenHeight: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: vertical stretch (доля высоты экрана, 0..1, 0=выкл)' })
    horizontalVerticalStretchByScreenHeight: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: vertical stretch (доля высоты экрана, 0..1, 0=выкл)' })
    widePortraitVerticalStretchByScreenHeight: number = 0;

    @property({ type: CCFloat, tooltip: 'Portrait: top margin при vertical stretch (доля высоты экрана)' })
    portraitStretchTopRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Portrait: bottom margin при vertical stretch (доля высоты экрана)' })
    portraitStretchBottomRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: top margin при vertical stretch (доля высоты экрана)' })
    horizontalStretchTopRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Horizontal: bottom margin при vertical stretch (доля высоты экрана)' })
    horizontalStretchBottomRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: top margin при vertical stretch (доля высоты экрана)' })
    widePortraitStretchTopRatio: number = 0;
    @property({ type: CCFloat, tooltip: 'Wide Portrait: bottom margin при vertical stretch (доля высоты экрана)' })
    widePortraitStretchBottomRatio: number = 0;

    @property({ type: CCFloat, tooltip: 'Макс aspect (width/height) для Wide Portrait' })
    widePortraitAspectThreshold: number = 1.33;

    private _widget: Widget | null = null;

    start() {
        this._widget = this.getComponent(Widget);
        if (!this._widget) return;
        this.applyMargins();
        const adaptive = AdaptiveController.instance;
        if (adaptive && adaptive.node) {
            adaptive.node.on('resize', this.onOrientationChanged, this);
        }
    }

    onDestroy() {
        const adaptive = AdaptiveController.instance;
        if (adaptive && adaptive.node) {
            adaptive.node.off('resize', this.onOrientationChanged, this);
        }
    }

    private onOrientationChanged = () => {
        this.applyMargins();
    };

    private applyMargins() {
        if (!this._widget) return;
        const size = view.getVisibleSize();

        // База для расчёта отступов (по умолчанию — экран, как было раньше).
        // Если задана референс-нода — берём её "реальный" размер в UI-координатах: UITransform size * local scale.
        let baseWidth = size.width;
        let baseHeight = size.height;
        if (this.marginsReferenceNode) {
            const ui = this.marginsReferenceNode.getComponent(UITransform);
            if (ui) {
                baseWidth = ui.width * Math.abs(this.marginsReferenceNode.scale.x);
                baseHeight = ui.height * Math.abs(this.marginsReferenceNode.scale.y);
            }
        }

        const mode = LayoutModeHelper.getMode(this.widePortraitAspectThreshold);

        const top = LayoutModeHelper.pickByMode(
            mode,
            this.portraitTopRatio,
            this.horizontalTopRatio,
            this.widePortraitTopRatio
        );
        const bottom = LayoutModeHelper.pickByMode(
            mode,
            this.portraitBottomRatio,
            this.horizontalBottomRatio,
            this.widePortraitBottomRatio
        );
        const left = LayoutModeHelper.pickByMode(
            mode,
            this.portraitLeftRatio,
            this.horizontalLeftRatio,
            this.widePortraitLeftRatio
        );
        const right = LayoutModeHelper.pickByMode(
            mode,
            this.portraitRightRatio,
            this.horizontalRightRatio,
            this.widePortraitRightRatio
        );
        const hCenter = LayoutModeHelper.pickByMode(
            mode,
            this.portraitHorizontalCenter,
            this.horizontalHorizontalCenter,
            this.widePortraitHorizontalCenter
        );
        const vCenter = LayoutModeHelper.pickByMode(
            mode,
            this.portraitVerticalCenter,
            this.horizontalVerticalCenter,
            this.widePortraitVerticalCenter
        );
        const horizontalStretchRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitHorizontalStretchByScreenWidth,
            this.horizontalHorizontalStretchByScreenWidth,
            this.widePortraitHorizontalStretchByScreenWidth
        );
        const verticalStretchRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitVerticalStretchByScreenHeight,
            this.horizontalVerticalStretchByScreenHeight,
            this.widePortraitVerticalStretchByScreenHeight
        );
        const stretchLeftRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitStretchLeftRatio,
            this.horizontalStretchLeftRatio,
            this.widePortraitStretchLeftRatio
        );
        const stretchRightRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitStretchRightRatio,
            this.horizontalStretchRightRatio,
            this.widePortraitStretchRightRatio
        );
        const stretchTopRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitStretchTopRatio,
            this.horizontalStretchTopRatio,
            this.widePortraitStretchTopRatio
        );
        const stretchBottomRatioRaw = LayoutModeHelper.pickByMode(
            mode,
            this.portraitStretchBottomRatio,
            this.horizontalStretchBottomRatio,
            this.widePortraitStretchBottomRatio
        );
        const horizontalStretchRatio = Math.max(0, Math.min(1, horizontalStretchRatioRaw));
        const verticalStretchRatio = Math.max(0, Math.min(1, verticalStretchRatioRaw));
        // stretch-margins могут быть отрицательными (в отличие от stretch ratio 0..1)
        const stretchLeftRatio = stretchLeftRatioRaw;
        const stretchRightRatio = stretchRightRatioRaw;
        const stretchTopRatio = stretchTopRatioRaw;
        const stretchBottomRatio = stretchBottomRatioRaw;
        const useHorizontalStretch = horizontalStretchRatio > 0;
        const useVerticalStretch = verticalStretchRatio > 0;

        if (top !== 0) this._widget.top = baseHeight * top;
        if (bottom !== 0) this._widget.bottom = baseHeight * bottom;
        if (left !== 0) this._widget.left = baseWidth * left;
        if (right !== 0) this._widget.right = baseWidth * right;
        if (hCenter !== 0) this._widget.horizontalCenter = baseWidth * hCenter;
        if (vCenter !== 0) this._widget.verticalCenter = baseHeight * vCenter;

        if (useHorizontalStretch) {
            const targetWidth = baseWidth * horizontalStretchRatio;
            const baseLeftMargin = left !== 0 ? baseWidth * left : 0;
            const baseRightMargin = right !== 0 ? baseWidth * right : 0;
            const hasExplicitStretchMargins = stretchLeftRatio !== 0 || stretchRightRatio !== 0;
            let leftMargin = stretchLeftRatio !== 0 ? baseWidth * stretchLeftRatio : baseLeftMargin;
            let rightMargin = stretchRightRatio !== 0 ? baseWidth * stretchRightRatio : baseRightMargin;

            if (!hasExplicitStretchMargins && leftMargin <= 0 && rightMargin <= 0) {
                const sideMargin = Math.max(0, (baseWidth - targetWidth) * 0.5);
                leftMargin = sideMargin;
                rightMargin = sideMargin;
            }

            // Если margins заданы явно, используем их напрямую (как в cc.Widget stretch).
            // Если не заданы явно — используем автоподбор от targetWidth с безопасным ограничением.
            if (!hasExplicitStretchMargins) {
                const totalMargins = leftMargin + rightMargin;
                const maxAllowedMargins = Math.max(0, baseWidth - targetWidth);
                if (totalMargins > maxAllowedMargins && totalMargins > 0) {
                    const k = maxAllowedMargins / totalMargins;
                    leftMargin *= k;
                    rightMargin *= k;
                }
            }

            this._widget.left = leftMargin;
            this._widget.right = rightMargin;
        }

        if (useVerticalStretch) {
            const targetHeight = baseHeight * verticalStretchRatio;
            const baseTopMargin = top !== 0 ? baseHeight * top : 0;
            const baseBottomMargin = bottom !== 0 ? baseHeight * bottom : 0;
            const hasExplicitStretchMargins = stretchTopRatio !== 0 || stretchBottomRatio !== 0;
            let topMargin = stretchTopRatio !== 0 ? baseHeight * stretchTopRatio : baseTopMargin;
            let bottomMargin = stretchBottomRatio !== 0 ? baseHeight * stretchBottomRatio : baseBottomMargin;

            if (!hasExplicitStretchMargins && topMargin <= 0 && bottomMargin <= 0) {
                const sideMargin = Math.max(0, (baseHeight - targetHeight) * 0.5);
                topMargin = sideMargin;
                bottomMargin = sideMargin;
            }

            // Если margins заданы явно, используем их напрямую (как в cc.Widget stretch).
            // Если не заданы явно — используем автоподбор от targetHeight с безопасным ограничением.
            if (!hasExplicitStretchMargins) {
                const totalMargins = topMargin + bottomMargin;
                const maxAllowedMargins = Math.max(0, baseHeight - targetHeight);
                if (totalMargins > maxAllowedMargins && totalMargins > 0) {
                    const k = maxAllowedMargins / totalMargins;
                    topMargin *= k;
                    bottomMargin *= k;
                }
            }

            this._widget.top = topMargin;
            this._widget.bottom = bottomMargin;
        }

        // Stretch имеет приоритет над обычными отступами, иначе значения конфликтуют.
        this._widget.isAlignTop = useVerticalStretch || top !== 0;
        this._widget.isAlignBottom = useVerticalStretch || bottom !== 0;
        this._widget.isAlignLeft = useHorizontalStretch || left !== 0;
        this._widget.isAlignRight = useHorizontalStretch || right !== 0;
        this._widget.isAlignHorizontalCenter = !useHorizontalStretch && hCenter !== 0;
        this._widget.isAlignVerticalCenter = !useVerticalStretch && vCenter !== 0;

        this._widget.updateAlignment();
        this.scheduleOnce(() => this._widget && this._widget.updateAlignment(), 0.06);
    }
}