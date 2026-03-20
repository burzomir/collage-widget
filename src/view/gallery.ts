import { GalleryEvent } from "../event";
import { Tab, type Model, type Msg } from "../model";
import { createTile } from "./tile";

export class GalleryElement extends HTMLElement {
  private _model: Model | null = null;
  private _tiles: Map<string, HTMLLabelElement> = new Map();
  private _container: HTMLDivElement | null = null;

  set model(value: Model) {
    this._model = value;
    this.render();
  }

  get model(): Model | null {
    return this._model;
  }

  private render(): void {
    if (!this._model) return;
    const { images, selected, selectedTab } = this._model;

    if (selectedTab !== Tab.Gallery) {
      this.style.display = "none";
    } else {
      this.style.display = "block";
    }

    if (!this._container) {
      this._container = document.createElement("div");
      this._container.className = "gallery";
      this.appendChild(this._container);
    }

    for (const [id, tile] of this._tiles) {
      if (!images[id]) {
        tile.remove();
        this._tiles.delete(id);
      }
    }

    for (const image of Object.values(images)) {
      if (!this._tiles.has(image.id)) {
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
        this._tiles.set(image.id, tile);
      }

      const tile = this._tiles.get(image.id)!;
      const checkbox = tile.querySelector<HTMLInputElement>(
        "input.tile__checkbox",
      )!;
      checkbox.checked = selected.includes(image.id);
      this._container.appendChild(tile);
    }
  }
}

customElements.define("gallery-element", GalleryElement);

declare global {
  interface HTMLElementTagNameMap {
    "gallery-element": GalleryElement;
  }
}
