import { GalleryEvent } from "../event";
import type { Model } from "../model";

export class SelectionElement extends HTMLElement {
  private _model: Model | null = null;
  private _wrappers: Map<string, HTMLDivElement> = new Map();
  private _onKeydown: ((e: KeyboardEvent) => void) | null = null;

  connectedCallback() {
    this._onKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        this.dispatchEvent(new GalleryEvent({ type: "SwappingCancelled" }));
      }
    };
    document.addEventListener("keydown", this._onKeydown);
  }

  disconnectedCallback() {
    if (this._onKeydown) {
      document.removeEventListener("keydown", this._onKeydown);
      this._onKeydown = null;
    }
  }
  private _itemsContainer: HTMLDivElement | null = null;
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
          if (this._model?.swapping?.key === id) {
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

        let _touchDragTarget: HTMLDivElement | null = null;
        let _touchGhost: HTMLDivElement | null = null;
        let _touchOffsetX = 0;
        let _touchOffsetY = 0;
        let _scrollRaf: number | null = null;

        const stopScroll = () => {
          if (_scrollRaf !== null) { cancelAnimationFrame(_scrollRaf); _scrollRaf = null; }
        };

        const startScroll = (speed: number) => {
          stopScroll();
          const tick = () => {
            this.scrollLeft += speed;
            _scrollRaf = requestAnimationFrame(tick);
          };
          _scrollRaf = requestAnimationFrame(tick);
        };

        pill.addEventListener("touchstart", (e) => {
          e.preventDefault();
          stopScroll();
          wrapper.classList.add("selection__item--dragging");

          const touch = e.touches[0];
          const ghost = wrapper.cloneNode(true) as HTMLDivElement;
          const rect = wrapper.getBoundingClientRect();
          _touchOffsetX = touch.clientX - rect.left;
          _touchOffsetY = touch.clientY - rect.top;
          ghost.style.cssText = `
            position: fixed;
            pointer-events: none;
            z-index: 9999;
            width: ${rect.width}px;
            height: ${rect.height}px;
            left: ${rect.left}px;
            top: ${rect.top}px;
            opacity: 0.8;
            transform: scale(1.05);
            transition: none;
          `;
          document.body.appendChild(ghost);
          _touchGhost = ghost;
        }, { passive: false });

        pill.addEventListener("touchmove", (e) => {
          e.preventDefault();
          const touch = e.touches[0];

          if (_touchGhost) {
            _touchGhost.style.left = `${touch.clientX - _touchOffsetX}px`;
            _touchGhost.style.top = `${touch.clientY - _touchOffsetY}px`;
            _touchGhost.style.display = "none";
          }

          const containerRect = this.getBoundingClientRect();
          const EDGE = 60;
          const distLeft = touch.clientX - containerRect.left;
          const distRight = containerRect.right - touch.clientX;

          if (distLeft < EDGE) {
            startScroll(-Math.round((1 - distLeft / EDGE) * 12));
          } else if (distRight < EDGE) {
            startScroll(Math.round((1 - distRight / EDGE) * 12));
          } else {
            stopScroll();
          }

          const el = document.elementFromPoint(touch.clientX, touch.clientY);
          if (_touchGhost) _touchGhost.style.display = "";
          const target = el?.closest(".selection__item") as HTMLDivElement | null;
          if (_touchDragTarget && _touchDragTarget !== target) {
            _touchDragTarget.classList.remove("selection__item--dragging");
          }
          if (target && target !== wrapper) {
            target.classList.add("selection__item--dragging");
            _touchDragTarget = target;
          } else {
            _touchDragTarget = null;
          }
        }, { passive: false });

        pill.addEventListener("touchend", () => {
          stopScroll();
          wrapper.classList.remove("selection__item--dragging");
          _touchGhost?.remove();
          _touchGhost = null;

          if (_touchDragTarget) {
            _touchDragTarget.classList.remove("selection__item--dragging");
            if (this._model) {
              const targetId = [...this._wrappers.entries()].find(([, w]) => w === _touchDragTarget)?.[0];
              if (targetId !== undefined) {
                const targetIndex = this._model.selected.indexOf(targetId);
                this.dispatchEvent(new GalleryEvent({ type: "ImageDropped", id, index: targetIndex }));
              }
            }
            _touchDragTarget = null;
          }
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
      wrapper.classList.toggle("selection__item--swapping", swapping?.key === id);
      this._itemsContainer.appendChild(wrapper);
    }
  }
}

customElements.define("selection-element", SelectionElement);

declare global {
  interface HTMLElementTagNameMap {
    "selection-element": SelectionElement;
  }
}
