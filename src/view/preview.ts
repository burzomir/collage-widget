import { GalleryEvent } from "../event";
import type { Model } from "../model";

export class PreviewElement extends HTMLElement {
  private _model: Model | null = null;

  set model(value: Model) {
    this._model = value;
    this.render();
  }

  get model(): Model | null {
    return this._model;
  }

  private render(): void {
    if (!this._model) return;
    const { images, selected } = this._model;

    this.innerHTML = "";

    const container = document.createElement("div");
    container.className = "preview";

    for (const id of selected) {
      const image = images[id];
      if (!image) continue;

      const wrapper = document.createElement("div");
      wrapper.className = "preview__item";

      const img = document.createElement("img");
      img.src = image.url;
      img.className = "preview__img";

      const swapBtn = document.createElement("button");
      swapBtn.className = "preview__swap";
      swapBtn.textContent = "⇄";
      swapBtn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "SwappingStarted", id }));
      });

      const btn = document.createElement("button");
      btn.className = "preview__remove";
      btn.textContent = "✕";
      btn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "ImageDeselected", id }));
      });

      wrapper.appendChild(img);
      wrapper.appendChild(swapBtn);
      wrapper.appendChild(btn);
      container.appendChild(wrapper);
    }

    this.appendChild(container);
  }
}

customElements.define("preview-element", PreviewElement);
