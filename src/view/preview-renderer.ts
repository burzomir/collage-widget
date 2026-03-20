import type { Model } from "../model";
import { GalleryEvent } from "../event";

export class PreviewRendererElement extends HTMLElement {
  private _model: Model | null = null;

  constructor() {
    super();
    this.style.display = "none";
  }

  set model(value: Model) {
    const prevSelected = this._model?.selected;
    this._model = value;
    if (value.selected !== prevSelected) {
      this.renderCollage();
    }
  }

  private async renderCollage(): Promise<void> {
    const model = this._model;
    if (!model) return;

    const imageItems = model.selected
      .map((id) => model.images[id])
      .filter(Boolean);
    if (imageItems.length === 0) {
      this.dispatchEvent(new GalleryEvent({ type: "GotPreview", dataURL: null }));
      return;
    }

    const imgs = await Promise.all(
      imageItems.map((item) => {
        return new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = item.url;
        });
      }),
    );

    const maxHeight = Math.max(...imgs.map((i) => i.naturalHeight));
    const scaledWidths = imgs.map(
      (i) => i.naturalWidth * (maxHeight / i.naturalHeight),
    );
    const totalWidth = scaledWidths.reduce((sum, w) => sum + w, 0);

    const canvas = document.createElement("canvas");
    canvas.width = totalWidth;
    canvas.height = maxHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let x = 0;
    for (let i = 0; i < imgs.length; i++) {
      ctx.drawImage(imgs[i], x, 0, scaledWidths[i], maxHeight);
      x += scaledWidths[i];
    }

    const dataURL = canvas.toDataURL("image/png");
    this.dispatchEvent(new GalleryEvent({ type: "GotPreview", dataURL }));
  }
}

customElements.define("preview-renderer-element", PreviewRendererElement);

declare global {
  interface HTMLElementTagNameMap {
    "preview-renderer-element": PreviewRendererElement;
  }
}
