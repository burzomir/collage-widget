import { init, update } from "./model";
import type { Model } from "./model";
import { CollageWidgetEvent, gotImages, imageSelected } from "./event";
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
  private collageWidgetMsgHandler: ((e: CollageWidgetEvent) => void) | null = null;

  connectedCallback() {
    if (!this.collageWidgetMsgHandler) {
      this.innerHTML = `
      <selection-element></selection-element>
      <gallery-element></gallery-element>
      <preview-element></preview-element>
      <preview-renderer-element></preview-renderer-element>
      <appbar-element></appbar-element>
      `;

      this.gallery = this.querySelector("gallery-element");
      this.selection = this.querySelector("selection-element");
      this.preview = this.querySelector("preview-element");
      this.appBar = this.querySelector("appbar-element");
      this.previewRenderer = this.querySelector("preview-renderer-element");

      this.collageWidgetMsgHandler = (event: CollageWidgetEvent) => {
        const msg = event.detail;
        this.model = update(this.model, msg);
        this.updateModel();
      };
    }

    this.addEventListener("collagewidgetmsg", this.collageWidgetMsgHandler);
    this.updateModel();
  }

  disconnectedCallback() {
    if (this.collageWidgetMsgHandler) {
      this.removeEventListener("collagewidgetmsg", this.collageWidgetMsgHandler);
      this.collageWidgetMsgHandler = null;
    }
  }

  set images(value: Image[]) {
    this.dispatchEvent(gotImages(value));
  }

  set selected(ids: string[]) {
    for (const id of ids) {
      this.dispatchEvent(imageSelected(id));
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
