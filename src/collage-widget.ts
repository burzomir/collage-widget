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
  private model: Model = init();
  private gallery: GalleryElement | null = null;
  private selection: SelectionElement | null = null;
  private preview: PreviewElement | null = null;
  private appBar: AppBarElement | null = null;
  private previewRenderer: PreviewRendererElement | null = null;
  private galleryMsgHandler: ((e: GalleryEvent) => void) | null = null;

  connectedCallback() {
    if (!this.galleryMsgHandler) {
      this.innerHTML = `
        <appbar-element></appbar-element>
        <gallery-element></gallery-element>
        <selection-element></selection-element>
        <preview-element></preview-element>
        <preview-renderer-element></preview-renderer-element>
      `;

      this.gallery = this.querySelector("gallery-element");
      this.selection = this.querySelector("selection-element");
      this.preview = this.querySelector("preview-element");
      this.appBar = this.querySelector("appbar-element");
      this.previewRenderer = this.querySelector("preview-renderer-element");

      this.galleryMsgHandler = (event: GalleryEvent) => {
        const msg = event.detail;
        this.model = update(this.model, msg);
        this.updateModel();
      };
    }

    this.addEventListener("gallerymsg", this.galleryMsgHandler);
    this.updateModel();
  }

  disconnectedCallback() {
    if (this.galleryMsgHandler) {
      this.removeEventListener("gallerymsg", this.galleryMsgHandler);
      this.galleryMsgHandler = null;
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
    return this.model.selected.slice(0);
  }

  private updateModel(): void {
    const m = this.model;
    if (this.gallery) this.gallery.model = m;
    if (this.selection) this.selection.model = m;
    if (this.preview) this.preview.model = m;
    if (this.previewRenderer) this.previewRenderer.model = m;
    if (this.appBar) this.appBar.model = m;
  }
}

customElements.define("collage-widget", CollageWidgetElement);

declare global {
  interface HTMLElementTagNameMap {
    "collage-widget": CollageWidgetElement;
  }
}
