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

    let dragFromPill = false;

    for (const id of selected) {
      const image = images[id];
      if (!image) continue;

      const wrapper = document.createElement("div");
      wrapper.className = "preview__item";
      wrapper.draggable = true;

      const img = document.createElement("img");
      img.src = image.url;
      img.className = "preview__img";

      const swapBtn = document.createElement("button");
      swapBtn.className = "preview__swap";
      swapBtn.textContent = "⇄";
      swapBtn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "SwappingStarted", id }));
      });

      const pill = document.createElement("div");
      pill.className = "preview__pill";
      pill.addEventListener("mousedown", () => { dragFromPill = true; });

      const btn = document.createElement("button");
      btn.className = "preview__remove";
      btn.textContent = "✕";
      btn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "ImageDeselected", id }));
      });

      wrapper.addEventListener("mouseup", () => { dragFromPill = false; });

      wrapper.addEventListener("dragstart", (e) => {
        if (!dragFromPill) { e.preventDefault(); return; }
        e.dataTransfer!.setData("text/plain", id);
        wrapper.classList.add("preview__item--dragging");
      });

      wrapper.addEventListener("dragend", () => {
        dragFromPill = false;
        wrapper.classList.remove("preview__item--dragging");
      });

      wrapper.addEventListener("dragover", (e) => { e.preventDefault(); });

      wrapper.addEventListener("drop", (e) => {
        e.preventDefault();
        const sourceId = e.dataTransfer!.getData("text/plain");
        if (!this._model) return;
        const targetIndex = this._model.selected.indexOf(id);
        this.dispatchEvent(new GalleryEvent({ type: "ImageDropped", id: sourceId, index: targetIndex }));
      });

      wrapper.appendChild(img);
      wrapper.appendChild(swapBtn);
      wrapper.appendChild(pill);
      wrapper.appendChild(btn);
      container.appendChild(wrapper);
    }

    this.appendChild(container);
  }
}

customElements.define("preview-element", PreviewElement);
