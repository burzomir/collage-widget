import { GalleryEvent } from "../event";
import type { Model } from "../model";

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.dispatchEvent(new GalleryEvent({ type: "SwappingCancelled" }));
  }
});

export class SelectionElement extends HTMLElement {
  private _model: Model | null = null;
  private _wrappers: Map<string, HTMLDivElement> = new Map();
  private _itemsContainer: HTMLDivElement | null = null;
  private _controlsContainer: HTMLDivElement | null = null;
  private _dragFromPill = false;

  set model(value: Model) {
    this._model = value;
    this.render();
  }

  get model(): Model | null {
    return this._model;
  }

  private render(): void {
    if (!this._model) return;
    const { images, selected, swapping } = this._model;

    if (!this._itemsContainer) {
      this._itemsContainer = document.createElement("div");
      this._itemsContainer.className = "selection__items";
      this.appendChild(this._itemsContainer);
    }

    if (!this._controlsContainer) {
      this._controlsContainer = document.createElement("div");
      this._controlsContainer.className = "selection__controls";
      const openBtn = document.createElement("button");
      openBtn.className = "selection__open-preview";
      openBtn.textContent = "⛶";
      openBtn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "PreviewOpened" }));
      });
      this._controlsContainer.appendChild(openBtn);
      this.appendChild(this._controlsContainer);
    }

    for (const [id, wrapper] of this._wrappers) {
      if (!selected.includes(id)) {
        wrapper.remove();
        this._wrappers.delete(id);
      }
    }

    for (const id of selected) {
      const image = images[id];
      if (!image) continue;

      if (!this._wrappers.has(id)) {
        const wrapper = document.createElement("div");
        wrapper.className = "selection__item";
        wrapper.draggable = true;

        const img = document.createElement("img");
        img.src = image.url;
        img.className = "selection__img";

        const swapBtn = document.createElement("button");
        swapBtn.className = "selection__swap";
        swapBtn.textContent = "⇄";
        swapBtn.addEventListener("click", () => {
          if (this._model?.swapping === id) {
            this.dispatchEvent(new GalleryEvent({ type: "SwappingCancelled" }));
          } else {
            this.dispatchEvent(new GalleryEvent({ type: "SwappingStarted", id }));
          }
        });

        const pill = document.createElement("div");
        pill.className = "selection__pill";
        pill.addEventListener("mousedown", () => {
          this._dragFromPill = true;
        });

        const btn = document.createElement("button");
        btn.className = "selection__remove";
        btn.textContent = "✕";
        btn.addEventListener("click", () => {
          this.dispatchEvent(new GalleryEvent({ type: "ImageDeselected", id }));
        });

        wrapper.addEventListener("mouseup", () => {
          this._dragFromPill = false;
        });

        wrapper.addEventListener("dragstart", (e) => {
          if (!this._dragFromPill) {
            e.preventDefault();
            return;
          }
          e.dataTransfer!.setData("text/plain", id);
          wrapper.classList.add("selection__item--dragging");
        });

        wrapper.addEventListener("dragend", () => {
          this._dragFromPill = false;
          wrapper.classList.remove("selection__item--dragging");
        });

        wrapper.addEventListener("dragover", (e) => {
          e.preventDefault();
        });

        wrapper.addEventListener("drop", (e) => {
          e.preventDefault();
          const sourceId = e.dataTransfer!.getData("text/plain");
          if (!this._model) return;
          const targetIndex = this._model.selected.indexOf(id);
          this.dispatchEvent(
            new GalleryEvent({
              type: "ImageDropped",
              id: sourceId,
              index: targetIndex,
            }),
          );
        });

        wrapper.appendChild(img);
        wrapper.appendChild(swapBtn);
        wrapper.appendChild(pill);
        wrapper.appendChild(btn);

        this._wrappers.set(id, wrapper);
      }

      const wrapper = this._wrappers.get(id)!;
      wrapper.classList.toggle("selection__item--swapping", swapping === id);
      this._itemsContainer.appendChild(wrapper);
    }
  }
}

customElements.define("selection-element", SelectionElement);
