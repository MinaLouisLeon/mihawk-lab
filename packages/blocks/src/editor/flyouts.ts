// The list of blocks beside (Block mode) or under (Picture mode) the program. It always has the same
// size, so the program doesn't jump when the learner opens another category.
import * as Blockly from "blockly/core";

export const LIST_WIDTH = 330;
export const MONITOR_HEIGHT = 150;
export const PICTURE_LIST_HEIGHT = 200;
export const CATEGORY_ROW = 64; // of these, the round category buttons
const LIST_SCALE = 0.72;

/** Block mode: the Serial Monitor covers the bottom, but not beside the list. */
export class AboveMonitor extends Blockly.MetricsManager {
  covered = MONITOR_HEIGHT;
  override getSvgMetrics(): Blockly.utils.Size {
    const { width, height } = super.getSvgMetrics();
    return new Blockly.utils.Size(width, Math.max(0, height - this.covered));
  }
}

export class BlockList extends Blockly.VerticalFlyout {
  constructor(options: Blockly.Options) {
    super(options);
    (this as { MARGIN: number }).MARGIN = 18;
  }
  override position(): void {
    if (!this.isVisible()) return; // also before it belongs to a workspace
    const metrics = this.targetWorkspace.getMetricsManager() as AboveMonitor;
    metrics.covered = 0;
    super.position();
    metrics.covered = MONITOR_HEIGHT;
  }
  override getFlyoutScale(): number {
    return LIST_SCALE;
  }
  protected override reflowInternal_(): void {
    this.workspace_.scale = this.getFlyoutScale();
    if (this.RTL) {
      for (const item of this.getContents()) {
        const { right } = item.getElement().getBoundingRectangle();
        item.getElement().moveBy(LIST_WIDTH / this.workspace_.scale - this.MARGIN - this.tabWidth_ - right, 0);
      }
    }
    if (this.getWidth() === LIST_WIDTH) return;
    this.width_ = LIST_WIDTH;
    this.position();
    this.targetWorkspace.resizeContents();
    this.targetWorkspace.recordDragTargets();
  }
}

export class PictureList extends Blockly.HorizontalFlyout {
  protected override layout_(contents: Blockly.FlyoutItem[]): void {
    super.layout_(contents);
    // Under the category buttons, all standing on the same line.
    const bottom = PICTURE_LIST_HEIGHT / this.workspace_.scale - this.MARGIN;
    for (const item of contents) item.getElement().moveBy(0, bottom - item.getElement().getBoundingRectangle().bottom);
  }
  override position(): void {
    super.position();
    // In the middle, or from the first block when there is no room for all.
    const boxes = this.getContents().map((item) => item.getElement().getBoundingRectangle());
    if (!boxes.length) return;
    const left = Math.min(...boxes.map((box) => box.left));
    const width = Math.max(...boxes.map((box) => box.right)) - left;
    const move = Math.max(this.MARGIN, (this.getWidth() / this.workspace_.scale - width) / 2) - left;
    for (const item of this.getContents()) item.getElement().moveBy(move, 0);
  }
  protected override reflowInternal_(): void {
    this.workspace_.scale = this.getFlyoutScale();
    if (this.getHeight() === PICTURE_LIST_HEIGHT) return;
    this.height_ = PICTURE_LIST_HEIGHT;
    this.position();
    this.targetWorkspace.resizeContents();
    this.targetWorkspace.recordDragTargets();
  }
}
