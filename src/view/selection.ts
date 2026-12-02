/**
 * @module selection
 *
 * A toolbar component displaying the user's currently selected images.
 *
 * ## Usage
 * Create a `<selection-element>` and set its `model` property to render the
 * current selection state.
 *
 * ## User interactions
 * - **Swap** – replace an image with another from the gallery.
 * - **Reorder** – change an image's position via drag-and-drop or keyboard.
 * - **Remove** – delete an image from the selection.
 *
 * ## Keyboard navigation
 * - Arrow keys move focus between items in the toolbar.
 * - Enter / Space opens the action buttons for the focused item.
 * - Arrow keys then move between action buttons (swap, reorder, remove).
 * - During reorder mode, arrow keys move the item; Enter confirms, Escape cancels.
 *
 * ## Accessibility
 * - The component uses an ARIA `list` role with a "Selected images" label.
 * - Each item is a `listitem` with a positional label ("Image N of M").
 * - Each item's action buttons (swap, reorder, remove) are direct children of the listitem.
 * - A live region announces reorder and swap operations to screen readers.
 */
import { imageDeselected, reorderingStarted, reorderingStopped, reorderingCancelled, swappingStarted, swappingCancelled } from "../event";
import type { Image, Model } from "../model";

class SelectionItemElement extends HTMLElement {
  private _img!: HTMLImageElement;
  private _tooltip!: HTMLDivElement;
  private _image: Image | null = null;
  private _initialized = false;
  private _index = 0;
  private _total = 0;
  private _reorderingActive = false;
  private _isReordering = false;

  connectedCallback() {
    if (this._initialized) return;
    this._initialized = true;

    this.setAttribute("role", "listitem");
    this.tabIndex = -1;

    const tooltipId = `tooltip-${Math.random().toString(36).slice(2)}`;
    this.innerHTML = `
      <img class="selection__img" alt="" aria-hidden="true" />
      <div role="tooltip" id="${tooltipId}" class="visually-hidden" aria-hidden="true"></div>
      <div class="selection__buttons">
        <button class="selection__swap" tabindex="-1" aria-label="Swap">⇅</button>
        <button class="selection__reorder" tabindex="-1" aria-label="Reorder">⇄</button>
        <button class="selection__remove" tabindex="-1" aria-label="Remove">✕</button>
      </div>
    `;

    this._img = this.querySelector("img")!;
    this._tooltip = this.querySelector("[role=tooltip]")!;
    this.setAttribute("aria-describedby", tooltipId);

    this.querySelector(".selection__swap")!.addEventListener("click", () => {
      if (this._image) this.dispatchEvent(swappingStarted(this._image.id));
    });

    this.querySelector(".selection__reorder")!.addEventListener("click", () => {
      if (!this._image) return;
      if (this.classList.contains("selection__item--reordering")) {
        this.dispatchEvent(reorderingStopped(this._index));
      } else {
        this.dispatchEvent(reorderingStarted(this._image.id));
      }
    });

    this.querySelector(".selection__remove")!.addEventListener("click", () => {
      if (this._image) this.dispatchEvent(imageDeselected(this._image.id));
    });

    this.addEventListener("click", () => {
      if (this.classList.contains("selection__item--reordering")) return;
      if (!this._reorderingActive) return;
      this.dispatchEvent(reorderingStopped(this._index));
    });

    this.addEventListener("keydown", (event: KeyboardEvent) => {
      const buttons = Array.from(this.querySelectorAll<HTMLElement>(".selection__buttons button"));
      if (document.activeElement === this) {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          buttons[0]?.focus();
        }
      } else if (buttons.includes(document.activeElement as HTMLElement) && !this._reorderingActive) {
        const idx = buttons.indexOf(document.activeElement as HTMLElement);
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          event.stopPropagation();
          buttons[idx - 1]?.focus();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          event.stopPropagation();
          buttons[idx + 1]?.focus();
        } else if (event.key === "Escape") {
          event.preventDefault();
          this.focus();
        }
      }
    });

    if (this._image) this._apply(this._image);
  }

  set image(value: Image) {
    this._image = value;
    if (this._initialized) this._apply(value);
  }

  private _apply(image: Image) {
    this._img.src = image.url;
    this._updateAriaLabel(image);
    this._tooltip.textContent = image.description;
  }

  private _updateAriaLabel(image: Image = this._image!) {
    if (!image) return;
    if (this._total > 0) {
      this.setAttribute("aria-label", `${image.label}, image ${this._index + 1} of ${this._total}`);
    } else {
      this.setAttribute("aria-label", image.label);
    }
  }

  set isSwapping(value: boolean) {
    this.classList.toggle("selection__item--swapping", value);
  }

  set isReordering(value: boolean) {
    this._isReordering = value;
    this.classList.toggle("selection__item--reordering", value);
    this.querySelector(".selection__reorder")?.setAttribute("aria-pressed", String(value));
    this._updateDropTargetState();
  }

  set reorderingActive(value: boolean) {
    this._reorderingActive = value;
    this._updateDropTargetState();
  }

  private _updateDropTargetState() {
    if (this._reorderingActive && !this._isReordering) {
      this.setAttribute("aria-roledescription", "drop target");
    } else {
      this.removeAttribute("aria-roledescription");
    }
  }

  set index(value: number) {
    this._index = value;
    if (this._image && this._initialized) this._updateAriaLabel();
  }

  set total(value: number) {
    this._total = value;
    if (this._image && this._initialized) this._updateAriaLabel();
  }
}

customElements.define("selection-item-element", SelectionItemElement);

export class SelectionElement extends HTMLElement {
  private _model: Model | null = null;
  private _wrappers: Map<string, SelectionItemElement> = new Map();
  private _navigationHandler: ((e: KeyboardEvent) => void) | null = null;
  private _reorderingHandler: ((e: KeyboardEvent) => void) | null = null;
  private _activeHandler: ((e: KeyboardEvent) => void) | null = null;
  private _liveRegion!: HTMLDivElement;
  private emptyMessage!: HTMLParagraphElement;

  private _prevReordering: string | null = null;
  private _reorderingCancelled = false;
  private _prevSwapping: string | null = null;
  private _swappingCancelled = false;
  private _announceFrameId: number | null = null;
  private _swappingIndex: number = -1;

  connectedCallback() {
    this._liveRegion = document.createElement("div");
    this._liveRegion.setAttribute("aria-live", "assertive");
    this._liveRegion.setAttribute("aria-atomic", "true");
    this._liveRegion.classList.add("visually-hidden");
    this.appendChild(this._liveRegion);

    this.emptyMessage = document.createElement("p");
    this.emptyMessage.className = "selection__empty";
    this.emptyMessage.textContent = "Select photos from the gallery to create a collage.";
    this.appendChild(this.emptyMessage);

    this._navigationHandler = (event: KeyboardEvent) => {
      const items = Array.from(this.querySelectorAll<HTMLElement>("selection-item-element"));
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const focused = document.activeElement;
        const idx = items.indexOf(focused as HTMLElement);
        if (idx !== -1) {
          const next = event.key === "ArrowLeft" ? items[idx - 1] : items[idx + 1];
          if (next) {
            (items[idx] as HTMLElement).tabIndex = -1;
            next.tabIndex = 0;
            next.focus();
          }
        }
      } else if (event.key === "Escape") {
        this._swappingCancelled = true;
        this._reorderingCancelled = true;
        this.dispatchEvent(swappingCancelled());
        this.dispatchEvent(reorderingCancelled());
      }
    };

    this._reorderingHandler = (event: KeyboardEvent) => {
      if (!this._model?.reordering) return;
      const id = this._model.reordering;
      const currentIndex = this._model.selected.indexOf(id);

      if (event.key === "ArrowLeft" && currentIndex > 0) {
        this.dispatchEvent(reorderingStopped(currentIndex - 1));
        this.dispatchEvent(reorderingStarted(id));
      } else if (event.key === "ArrowRight" && currentIndex < this._model.selected.length - 1) {
        this.dispatchEvent(reorderingStopped(currentIndex + 1));
        this.dispatchEvent(reorderingStarted(id));
      } else if (event.key === " ") {
        this.dispatchEvent(reorderingStopped(currentIndex));
      } else if (event.key === "Escape") {
        this._reorderingCancelled = true;
        this.dispatchEvent(reorderingCancelled());
      }
    };

    this.enterNavigationMode();

    if (this._model) this.render();
  }

  disconnectedCallback() {
    if (this._activeHandler) {
      document.removeEventListener("keydown", this._activeHandler);
      this._activeHandler = null;
    }
    if (this._announceFrameId !== null) {
      cancelAnimationFrame(this._announceFrameId);
    }
  }

  private announce(msg: string) {
    this._liveRegion.textContent = "";
    queueMicrotask(() => {
      this._liveRegion.textContent = msg;
    });
  }

  private enterNavigationMode() {
    if (this._activeHandler) document.removeEventListener("keydown", this._activeHandler);
    this._activeHandler = this._navigationHandler;
    if (this._activeHandler) document.addEventListener("keydown", this._activeHandler);
  }

  private enterReorderingMode() {
    if (this._activeHandler) document.removeEventListener("keydown", this._activeHandler);
    this._activeHandler = this._reorderingHandler;
    if (this._activeHandler) document.addEventListener("keydown", this._activeHandler);
  }

  set model(value: Model) {
    this._model = value;
    this.render();
    if (this._model.reordering !== null) {
      this.enterReorderingMode();
    } else {
      this.enterNavigationMode();
    }
    this._scheduleAnnouncements();
  }

  get model(): Model | null {
    return this._model;
  }

  private _scheduleAnnouncements() {
    if (this._announceFrameId !== null) return;
    this._announceFrameId = requestAnimationFrame(() => {
      this._announceFrameId = null;
      this._processAnnouncements();
    });
  }

  private _processAnnouncements() {
    if (!this._model) return;
    const { reordering, swapping, selected, images } = this._model;
    const currentReordering = reordering;
    const currentSwapping = swapping?.key ?? null;

    // Reordering announcements
    if (this._prevReordering === null && currentReordering !== null) {
      const image = images[currentReordering];
      const pos = selected.indexOf(currentReordering) + 1;
      if (image) {
        this.announce(
          `Reordering ${image.label}, position ${pos} of ${selected.length}. Use arrow keys to move, Space to confirm, Escape to cancel.`
        );
      }
    } else if (this._prevReordering !== null && currentReordering === this._prevReordering) {
      const pos = selected.indexOf(currentReordering) + 1;
      this.announce(`Moved to position ${pos} of ${selected.length}`);
    } else if (this._prevReordering !== null && currentReordering === null) {
      if (this._reorderingCancelled) {
        this.announce("Reordering cancelled");
      } else {
        const image = images[this._prevReordering];
        const pos = selected.indexOf(this._prevReordering) + 1;
        if (image) {
          this.announce(`Reordering complete, ${image.label} now at position ${pos} of ${selected.length}`);
        }
      }
    }

    // Swapping announcements
    if (this._prevSwapping === null && currentSwapping !== null) {
      const image = images[currentSwapping];
      if (image) {
        this.announce(`Swapping ${image.label}. Go to gallery to pick a replacement, or press Escape to cancel.`);
      }
    } else if (this._prevSwapping !== null && currentSwapping === null) {
      if (this._swappingCancelled) {
        this.announce("Swap cancelled");
      } else {
        const oldImage = images[this._prevSwapping];
        const newKey = selected[this._swappingIndex];
        const newImage = newKey ? images[newKey] : null;
        if (oldImage && newImage) {
          this.announce(`Swap complete, replaced ${oldImage.label} with ${newImage.label}`);
        } else {
          this.announce("Swap complete");
        }
      }
    }

    this._prevReordering = currentReordering;
    this._prevSwapping = currentSwapping;
    this._reorderingCancelled = false;
    this._swappingCancelled = false;
    if (currentSwapping === null) {
      this._swappingIndex = -1;
    }
  }

  private render(): void {
    if (!this._model) return;
    const { images, selected, swapping, reordering } = this._model;

    const empty = selected.length === 0;
    this.emptyMessage.hidden = !empty;
    if (empty) {
      this.removeAttribute("role");
      this.removeAttribute("aria-label");
    } else {
      this.setAttribute("role", "list");
      this.setAttribute("aria-label", "Selected images");
    }

    if (swapping && this._swappingIndex === -1) {
      this._swappingIndex = selected.indexOf(swapping.key);
    }

    const swapJustEnded = !swapping && this._swappingIndex !== -1;

    const focusedElement = this.contains(document.activeElement) ? document.activeElement as HTMLElement : null;
    let focusedIndex = -1;
    if (focusedElement) {
      const oldItems = Array.from(this.querySelectorAll<HTMLElement>("selection-item-element"));
      focusedIndex = oldItems.indexOf(focusedElement as HTMLElement);
      if (focusedIndex === -1) {
        // Focus might be on a button inside an item
        const parentItem = focusedElement.closest("selection-item-element");
        if (parentItem) focusedIndex = oldItems.indexOf(parentItem as HTMLElement);
      }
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
        const item = document.createElement("selection-item-element");
        item.image = image;
        this._wrappers.set(id, item);
      }

      const item = this._wrappers.get(id)!;
      item.isSwapping = swapping?.key === id;
      item.isReordering = reordering === id;
      item.reorderingActive = reordering !== null;
      item.index = selected.indexOf(id);
      item.total = selected.length;
      this.appendChild(item);
    }

    if (focusedElement && this.contains(focusedElement)) {
      focusedElement.focus();
    } else if (focusedIndex !== -1) {
      // Focused element was removed — recover focus to nearest item
      const items = Array.from(this.querySelectorAll<HTMLElement>("selection-item-element"));
      if (items.length > 0) {
        const targetIndex = Math.min(focusedIndex, items.length - 1);
        items[targetIndex].tabIndex = 0;
        items[targetIndex].focus();
      }
    }

    const items = Array.from(this.querySelectorAll<HTMLElement>("selection-item-element"));
    const hasFocus = items.some(item => item === document.activeElement || item.contains(document.activeElement));
    if (!hasFocus) {
      items.forEach((item, i) => { item.tabIndex = i === 0 ? 0 : -1; });
    }

    if (swapJustEnded) {
      const targetIndex = Math.min(this._swappingIndex, items.length - 1);
      if (targetIndex >= 0 && items[targetIndex]) {
        items[targetIndex].tabIndex = 0;
        const swapButton = items[targetIndex].querySelector<HTMLElement>(".selection__swap");
        (swapButton ?? items[targetIndex]).focus();
      }
    }
  }
}

customElements.define("selection-element", SelectionElement);

declare global {
  interface HTMLElementTagNameMap {
    "selection-element": SelectionElement;
    "selection-item-element": SelectionItemElement;
  }
}
