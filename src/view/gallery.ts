import { imageSelected, imageDeselected, swappingFinished, swappingCancelled } from "../event";
import { Tab, type Model } from "../model";
import { createTile } from "./tile";

export class GalleryElement extends HTMLElement {
  private _model: Model | null = null;
  private _tiles: Map<string, HTMLLabelElement> = new Map();
  private _container: HTMLDivElement | null = null;
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;
  private focusedKey: string | null = null;
  private containerFocusinBound = false;
  private initialized = false;
  private previousSwapping: string | null = null;
  private liveRegion: HTMLDivElement | null = null;
  private swappingCancelled = false;
  private previousLimitReached = false;
  private swappingIndex = -1;
  private announceFrameId: number | null = null;

  set model(value: Model) {
    this._model = value;
    this.render();
  }

  get model(): Model | null {
    return this._model;
  }

  connectedCallback() {
    if (this.initialized) return;
    this.initialized = true;

    this.liveRegion = document.createElement("div");
    this.liveRegion.setAttribute("aria-live", "assertive");
    this.liveRegion.setAttribute("aria-atomic", "true");
    this.liveRegion.classList.add("visually-hidden");
    this.appendChild(this.liveRegion);

    this.keydownHandler = (e: KeyboardEvent) => this.handleKeydown(e);
    document.addEventListener("keydown", this.keydownHandler);

    if (this._model) this.render();
  }

  disconnectedCallback() {
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
    if (this.announceFrameId !== null) {
      cancelAnimationFrame(this.announceFrameId);
    }
  }

  private getTiles(): HTMLLabelElement[] {
    if (!this._container) return [];
    return Array.from(this._container.querySelectorAll<HTMLLabelElement>("label.tile"));
  }

  private keyForTile(tile: HTMLLabelElement): string {
    return tile.querySelector<HTMLInputElement>("input.tile__checkbox")!.value;
  }

  private setFocus(key: string | null) {
    for (const tile of this.getTiles()) {
      const checkbox = tile.querySelector<HTMLInputElement>("input.tile__checkbox")!;
      const focused = checkbox.value === key;
      tile.tabIndex = focused ? 0 : -1;
      checkbox.tabIndex = -1;
    }
    this.focusedKey = key;
  }

  private getColumnCount(): number {
    if (!this._container) return 1;
    const computed = getComputedStyle(this._container).gridTemplateColumns;
    return computed.split(" ").length;
  }

  private findNeighbor(
    current: HTMLLabelElement,
    key: string,
    tiles: HTMLLabelElement[]
  ): HTMLLabelElement | null {
    const idx = tiles.indexOf(current);
    if (idx === -1) return null;

    const total = tiles.length;
    const numCols = this.getColumnCount();
    const row = Math.floor(idx / numCols);
    const col = idx % numCols;

    let targetIdx: number;
    switch (key) {
      case "ArrowRight":
        if (col >= numCols - 1 || idx + 1 >= total) return null;
        targetIdx = idx + 1;
        break;
      case "ArrowLeft":
        if (col === 0) return null;
        targetIdx = idx - 1;
        break;
      case "ArrowDown": {
        const nextRowStart = (row + 1) * numCols;
        if (nextRowStart >= total) return null;
        targetIdx = Math.min(nextRowStart + col, total - 1);
        break;
      }
      case "ArrowUp": {
        if (row === 0) return null;
        targetIdx = (row - 1) * numCols + col;
        break;
      }
      default:
        return null;
    }

    return tiles[targetIdx] ?? null;
  }

  private announce(msg: string) {
    if (!this.liveRegion) return;
    this.liveRegion.textContent = "";
    queueMicrotask(() => { this.liveRegion!.textContent = msg; });
  }

  private processSwapAnnouncements(swappingKey: string | null) {
    if (!this._model) return;
    if (this.previousSwapping === null && swappingKey !== null) {
      this.swappingIndex = this._model.selected.indexOf(swappingKey);
      const swapImage = this._model.images[swappingKey];
      if (swapImage) {
        this.scheduleAnnouncement(`Swapping ${swapImage.label}. Use arrow keys to navigate, Enter or Space to select a replacement, Escape to cancel.`);
      }
    } else if (this.previousSwapping !== null && swappingKey === null) {
      if (this.swappingCancelled) {
        this.scheduleAnnouncement("Swap cancelled");
      } else {
        const oldImage = this._model.images[this.previousSwapping];
        const newKey = this._model.selected[this.swappingIndex];
        const newImage = newKey ? this._model.images[newKey] : null;
        if (oldImage && newImage) {
          this.scheduleAnnouncement(`Swap complete, replaced ${oldImage.label} with ${newImage.label}`);
        } else {
          this.scheduleAnnouncement("Swap complete");
        }
      }
      this.swappingIndex = -1;
    }
    this.swappingCancelled = false;
  }

  private scheduleAnnouncement(msg: string) {
    if (this.announceFrameId !== null) {
      cancelAnimationFrame(this.announceFrameId);
    }
    this.announceFrameId = requestAnimationFrame(() => {
      this.announceFrameId = null;
      this.announce(msg);
    });
  }

  private handleKeydown(e: KeyboardEvent) {
    if (this.style.display === "none") return;
    const tiles = this.getTiles();

    const activeTile = (document.activeElement as HTMLElement)
      ?.closest<HTMLLabelElement>("label.tile");
    if (!activeTile || !this.contains(activeTile)) return;

    const ARROW_KEYS = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"];
    if (ARROW_KEYS.includes(e.key)) {
      e.preventDefault();
      e.stopPropagation();

      const neighbor = this.findNeighbor(activeTile, e.key, tiles);
      if (neighbor) {
        this.setFocus(this.keyForTile(neighbor));
        neighbor.focus();
        neighbor.scrollIntoView({ block: "nearest" });
      }
    } else if (e.key === "Escape" && this._model?.swapping) {
      e.preventDefault();
      this.swappingCancelled = true;
      this.dispatchEvent(swappingCancelled());
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (activeTile.getAttribute("aria-disabled") === "true") return;
      const checkbox = activeTile.querySelector<HTMLInputElement>("input.tile__checkbox")!;
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event("change"));
    }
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
      this._container.setAttribute("role", "grid");
      this._container.setAttribute("aria-label", "Image gallery");
      this.appendChild(this._container);
    }

    if (!this.containerFocusinBound && this._container) {
      this.containerFocusinBound = true;
      this._container.addEventListener("focusin", (e) => {
        const tile = (e.target as HTMLElement).closest<HTMLLabelElement>("label.tile");
        if (tile) this.setFocus(this.keyForTile(tile));
      });
    }

    let focusRecoveryIndex: number | null = null;
    const tilesBeforeRemoval = this.getTiles();
    for (const [id, tile] of this._tiles) {
      if (!images[id] && tile.contains(document.activeElement)) {
        focusRecoveryIndex = tilesBeforeRemoval.indexOf(tile);
        break;
      }
    }

    for (const [id, tile] of this._tiles) {
      if (!images[id]) {
        tile.remove();
        this._tiles.delete(id);
      }
    }

    if (focusRecoveryIndex !== null) {
      const remainingTiles = this.getTiles();
      if (remainingTiles.length > 0) {
        const targetIndex = Math.min(focusRecoveryIndex, remainingTiles.length - 1);
        const targetKey = this.keyForTile(remainingTiles[targetIndex]);
        this.setFocus(targetKey);
        remainingTiles[targetIndex].focus();
      }
    }

    const hadFocus = this._container.contains(document.activeElement);

    for (const image of Object.values(images)) {
      if (!this._tiles.has(image.id)) {
        const img = document.createElement("img");
        img.src = image.url;
        img.alt = "";

        const tile = createTile({
          img,
          key: image.id,
          name: "gallery",
          onChange: (key, checked) => {
            if (this._model?.swapping) {
              this.dispatchEvent(swappingFinished(key));
            } else if (checked) {
              this.dispatchEvent(imageSelected(key));
              this.announce(`${image.label} selected`);
            } else {
              this.dispatchEvent(imageDeselected(key));
              this.announce(`${image.label} deselected`);
            }
          },
        });
        tile.tabIndex = -1;
        tile.setAttribute("role", "checkbox");
        tile.setAttribute("aria-label", image.label);
        const cb = tile.querySelector<HTMLInputElement>("input.tile__checkbox")!;
        cb.tabIndex = -1;
        cb.setAttribute("aria-hidden", "true");
        this._tiles.set(image.id, tile);
      }

      const tile = this._tiles.get(image.id)!;
      const checkbox = tile.querySelector<HTMLInputElement>(
        "input.tile__checkbox",
      )!;
      const isSelected = selected.includes(image.id);
      checkbox.checked = isSelected;
      tile.setAttribute("aria-checked", String(isSelected));
      if (this._model.swapping) {
        tile.setAttribute("aria-roledescription", "swap target");
      } else {
        tile.removeAttribute("aria-roledescription");
      }
      const limitReached = selected.length >= this._model.selectionLimit;
      const tileDisabled = limitReached && !isSelected && !this._model.swapping;
      tile.setAttribute("aria-disabled", String(tileDisabled));
      tile.classList.toggle("tile--disabled", tileDisabled);
      checkbox.disabled = tileDisabled;
      this._container.appendChild(tile);
    }

    const limitReached = selected.length >= this._model.selectionLimit;
    if (limitReached && !this.previousLimitReached) {
      this.announce(`Selection limit of ${this._model.selectionLimit} reached`);
    }
    this.previousLimitReached = limitReached;

    const tiles = this.getTiles();
    if (tiles.length === 0) {
      this.focusedKey = null;
      this.processSwapAnnouncements(this._model.swapping?.key ?? null);
      this.previousSwapping = this._model.swapping?.key ?? null;
      return;
    }
    const focusedExists =
      this.focusedKey !== null &&
      tiles.some((t) => this.keyForTile(t) === this.focusedKey);
    if (!focusedExists) {
      this.focusedKey = this.keyForTile(tiles[0]);
    }
    this.setFocus(this.focusedKey);

    const swappingKey = this._model.swapping?.key ?? null;
    this.processSwapAnnouncements(swappingKey);
    if (this.previousSwapping === null && swappingKey !== null) {
      this.focusedKey = swappingKey;
      this.setFocus(swappingKey);
      const swapTile = tiles.find(t => this.keyForTile(t) === swappingKey);
      swapTile?.focus();
      swapTile?.scrollIntoView({ block: "nearest" });
    } else if (hadFocus) {
      const focusedTile = tiles.find((t) => this.keyForTile(t) === this.focusedKey);
      focusedTile?.focus();
      focusedTile?.scrollIntoView({ block: "nearest" });
    }
    this.previousSwapping = swappingKey;
  }
}

customElements.define("gallery-element", GalleryElement);

declare global {
  interface HTMLElementTagNameMap {
    "gallery-element": GalleryElement;
  }
}
