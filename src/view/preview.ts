import { GalleryEvent } from "../event";
import type { Model } from "../model";

export class PreviewElement extends HTMLElement {
  private _model: Model | null = null;
  private dialog: HTMLDialogElement;
  private canvas: HTMLCanvasElement;
  private scrollWrapper: HTMLDivElement;
  private scaleFactor: number = 1;

  constructor() {
    super();
    this.dialog = document.createElement("dialog");

    const controls = document.createElement("div");
    controls.className = "preview__controls";

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
      this.dispatchEvent(new GalleryEvent({ type: "PreviewClosed" }));
    });

    this.dialog.addEventListener("cancel", () => {
      this.dispatchEvent(new GalleryEvent({ type: "PreviewClosed" }));
    });

    const downloadBtn = document.createElement("button");
    downloadBtn.textContent = "Download";
    downloadBtn.addEventListener("click", () => {
      const link = document.createElement("a");
      link.download = "collage.png";
      link.href = this.canvas.toDataURL("image/png");
      link.click();
    });

    controls.appendChild(downloadBtn);
    controls.appendChild(closeBtn);

    this.scrollWrapper = document.createElement("div");
    this.scrollWrapper.className = "preview__scroll-wrapper";

    this.scrollWrapper.addEventListener("wheel", (e: WheelEvent) => {
      if (!e.shiftKey || e.deltaY === 0) return;
      e.preventDefault();
      const ZOOM_STEP = 1.05;

      // Record which canvas pixel is under the cursor before zooming
      const canvasRect = this.canvas.getBoundingClientRect();
      const pixelX = (e.clientX - canvasRect.left) / this.scaleFactor;
      const pixelY = (e.clientY - canvasRect.top) / this.scaleFactor;

      this.scaleFactor = e.deltaY < 0
        ? Math.min(10, this.scaleFactor * ZOOM_STEP)
        : Math.max(0.1, this.scaleFactor / ZOOM_STEP);
      this.applyScale();

      // Scroll so the same canvas pixel stays under the cursor
      const newCanvasRect = this.canvas.getBoundingClientRect();
      this.scrollWrapper.scrollLeft += (newCanvasRect.left + pixelX * this.scaleFactor) - e.clientX;
      this.scrollWrapper.scrollTop += (newCanvasRect.top + pixelY * this.scaleFactor) - e.clientY;
    }, { passive: false });

    this.canvas = document.createElement("canvas");
    this.canvas.className = "preview__canvas";

    this.scrollWrapper.appendChild(this.canvas);
    this.dialog.appendChild(controls);
    this.dialog.appendChild(this.scrollWrapper);
    this.appendChild(this.dialog);
  }

  set open(value: boolean) {
    if (value) {
      this.dialog.showModal();
    } else {
      this.dialog.close();
    }
  }

  get open(): boolean {
    return this.dialog.open;
  }

  set model(value: Model) {
    const wasOpen = this._model?.previewOpen ?? false;
    this._model = value;
    this.open = value.previewOpen;
    if (value.previewOpen && !wasOpen) {
      this.renderCollage();
    }
  }

  get model(): Model | null {
    return this._model;
  }

  private async renderCollage(): Promise<void> {
    const model = this._model;
    if (!model) return;

    const imageItems = model.selected.map(id => model.images[id]).filter(Boolean);
    if (imageItems.length === 0) return;

    const imgs = await Promise.all(
      imageItems.map(item => {
        return new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = item.url;
        });
      })
    );

    const maxHeight = Math.max(...imgs.map(i => i.naturalHeight));
    const scaledWidths = imgs.map(i => i.naturalWidth * (maxHeight / i.naturalHeight));
    const totalWidth = scaledWidths.reduce((sum, w) => sum + w, 0);

    this.canvas.width = totalWidth;
    this.canvas.height = maxHeight;

    const ctx = this.canvas.getContext("2d");
    if (!ctx) return;

    let x = 0;
    for (let i = 0; i < imgs.length; i++) {
      ctx.drawImage(imgs[i], x, 0, scaledWidths[i], maxHeight);
      x += scaledWidths[i];
    }

    this.fitToWrapper();
  }

  private applyScale(): void {
    this.canvas.style.width = `${Math.round(this.canvas.width * this.scaleFactor)}px`;
    this.canvas.style.height = `${Math.round(this.canvas.height * this.scaleFactor)}px`;
  }

  private fitToWrapper(): void {
    const wrapperWidth = this.scrollWrapper.clientWidth;
    const wrapperHeight = this.scrollWrapper.clientHeight;
    if (wrapperWidth === 0 || wrapperHeight === 0) return;
    this.scaleFactor = Math.min(wrapperWidth / this.canvas.width, wrapperHeight / this.canvas.height);
    this.applyScale();
  }
}

customElements.define("preview-element", PreviewElement);
