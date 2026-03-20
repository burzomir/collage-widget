import { init, update } from "./model";
import type { Model } from "./model";
import { GalleryEvent } from "./event";
import "./view/gallery";
import "./view/selection";
import "./view/preview";
import "./view/appbar";
import "./view/preview-renderer";
import type { GalleryElement } from "./view/gallery";
import type { SelectionElement } from "./view/selection";
import type { PreviewElement } from "./view/preview";
import type { AppBarElement } from "./view/appbar";
import type { PreviewRendererElement } from "./view/preview-renderer";
import type { Image } from "./model";

export class CollageWidgetElement extends HTMLElement {
  private _model: Model = init();
  private _galleryEl: GalleryElement | null = null;
  private _selectionEl: SelectionElement | null = null;
  private _previewEl: PreviewElement | null = null;
  private _appBarEl: AppBarElement | null = null;
  private _previewRendererEl: PreviewRendererElement | null = null;
  private _onMsg: ((e: Event) => void) | null = null;

  connectedCallback() {
    this.innerHTML = `
      <appbar-element></appbar-element>
      <gallery-element></gallery-element>
      <selection-element></selection-element>
      <preview-element></preview-element>
      <preview-renderer-element></preview-renderer-element>
    `;

    this._galleryEl = this.querySelector<GalleryElement>("gallery-element");
    this._selectionEl =
      this.querySelector<SelectionElement>("selection-element");
    this._previewEl = this.querySelector<PreviewElement>("preview-element");
    this._appBarEl = this.querySelector<AppBarElement>("appbar-element");
    this._previewRendererEl = this.querySelector<PreviewRendererElement>(
      "preview-renderer-element",
    );

    this._onMsg = (event: Event) => {
      const msg = (event as GalleryEvent).detail;
      this._model = update(this._model, msg);
      this._push();
    };

    this.addEventListener("gallerymsg", this._onMsg);
    this._push();
  }

  disconnectedCallback() {
    if (this._onMsg) {
      this.removeEventListener("gallerymsg", this._onMsg);
      this._onMsg = null;
    }
  }

  set images(value: Image[]) {
    this.dispatchEvent(new GalleryEvent({ type: "GotImages", images: value }));
  }

  set selected(ids: string[]) {
    for (const id of ids) {
      this.dispatchEvent(new GalleryEvent({ type: "ImageSelected", id }));
    }
  }

  get selected() {
    return this._model.selected.slice(0);
  }

  private _push(): void {
    const m = this._model;
    if (this._galleryEl) this._galleryEl.model = m;
    if (this._selectionEl) this._selectionEl.model = m;
    if (this._previewEl) this._previewEl.model = m;
    if (this._previewRendererEl) this._previewRendererEl.model = m;
    if (this._appBarEl) this._appBarEl.model = m;
  }
}

customElements.define("collage-widget", CollageWidgetElement);

declare global {
  interface HTMLElementTagNameMap {
    "collage-widget": CollageWidgetElement;
  }
}
