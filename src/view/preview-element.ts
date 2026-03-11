import { GalleryEvent } from "../event";
import type { Model } from "../model";

export class PreviewModalElement extends HTMLElement {
  private _model: Model | null = null;
  private dialog: HTMLDialogElement;

  constructor() {
    super();
    this.dialog = document.createElement("dialog");

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "Close";
    closeBtn.addEventListener("click", () => {
      this.dispatchEvent(new GalleryEvent({ type: "PreviewClosed" }));
    });

    this.dialog.addEventListener("cancel", () => {
      this.dispatchEvent(new GalleryEvent({ type: "PreviewClosed" }));
    });

    this.dialog.appendChild(closeBtn);
    this.appendChild(this.dialog);
  }

  set open(value: boolean) {
    if (value) {
      this.dialog.showModal();
    } else {
      this.dialog.close();
    }
  }

  get open(): boolean {
    return this.dialog.open;
  }

  set model(value: Model) {
    this._model = value;
    this.open = value.previewOpen;
  }

  get model(): Model | null {
    return this._model;
  }
}

customElements.define("preview-element", PreviewModalElement);
