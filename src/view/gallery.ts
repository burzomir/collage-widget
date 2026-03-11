import { GalleryEvent } from "../event";
import type { Model, Msg } from "../model";
import { createTile } from "./tile";

export class GalleryElement extends HTMLElement {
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

    const wrapper = document.createElement("div");
    wrapper.className = "gallery-container";

    const container = document.createElement("div");
    container.className = "gallery";

    for (const image of Object.values(images)) {
      const img = document.createElement("img");
      img.src = image.url;

      const tile = createTile({
        img,
        key: image.id,
        name: "gallery",
        onChange: (key, checked) => {
          let msg: Msg;
          if (this._model?.swapping) {
            msg = { type: "SwappingFinished", id: key };
          } else if (checked) {
            msg = { type: "ImageSelected", id: key };
          } else {
            msg = { type: "ImageDeselected", id: key };
          }
          this.dispatchEvent(new GalleryEvent(msg));
        },
      });
      const checkbox = tile.querySelector<HTMLInputElement>(
        "input.tile__checkbox",
      )!;
      checkbox.checked = selected.includes(image.id);

      container.appendChild(tile);
    }

    wrapper.appendChild(container);
    this.appendChild(wrapper);
  }
}

customElements.define("gallery-element", GalleryElement);
