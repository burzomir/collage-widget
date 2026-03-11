import { GalleryEvent } from "../event";
import type { Model } from "../model";

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    document.dispatchEvent(new GalleryEvent({ type: "SwappingCancelled" }));
  }
});

export class SelectionElement extends HTMLElement {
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
    const { images, selected, swapping } = this._model;

    this.innerHTML = "";

    let dragFromPill = false;

    const items = document.createElement("div");
    items.className = "selection__items";

    for (const id of selected) {
      const image = images[id];
      if (!image) continue;

      const wrapper = document.createElement("div");
      wrapper.className =
        "selection__item" + (swapping === id ? " selection__item--swapping" : "");
      wrapper.draggable = true;

      const img = document.createElement("img");
      img.src = image.url;
      img.className = "selection__img";

      const swapBtn = document.createElement("button");
      swapBtn.className = "selection__swap";
      swapBtn.textContent = "⇄";
      swapBtn.addEventListener("click", () => {
        if (swapping === id) {
          this.dispatchEvent(new GalleryEvent({ type: "SwappingCancelled" }));
        } else {
          this.dispatchEvent(new GalleryEvent({ type: "SwappingStarted", id }));
        }
      });

      const pill = document.createElement("div");
      pill.className = "selection__pill";
      pill.addEventListener("mousedown", () => {
        dragFromPill = true;
      });

      const btn = document.createElement("button");
      btn.className = "selection__remove";
      btn.textContent = "✕";
      btn.addEventListener("click", () => {
        this.dispatchEvent(new GalleryEvent({ type: "ImageDeselected", id }));
      });

      wrapper.addEventListener("mouseup", () => {
        dragFromPill = false;
      });

      wrapper.addEventListener("dragstart", (e) => {
        if (!dragFromPill) {
          e.preventDefault();
          return;
        }
        e.dataTransfer!.setData("text/plain", id);
        wrapper.classList.add("selection__item--dragging");
      });

      wrapper.addEventListener("dragend", () => {
        dragFromPill = false;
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
      items.appendChild(wrapper);
    }

    const controls = document.createElement("div");
    controls.className = "selection__controls";

    const openBtn = document.createElement("button");
    openBtn.textContent = "Open preview";
    openBtn.addEventListener("click", () => {
      this.dispatchEvent(new GalleryEvent({ type: "PreviewOpened" }));
    });
    controls.appendChild(openBtn);

    this.appendChild(items);
    this.appendChild(controls);
  }
}

customElements.define("selection-element", SelectionElement);
