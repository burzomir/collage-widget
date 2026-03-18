import type { Model } from "../model";

export class DownloadButtonElement extends HTMLElement {
  private _btn: HTMLButtonElement | null = null;
  private _dataURL: string | null = null;

  set model(model: Model) {
    this._dataURL = model.previewDataURL;
    this._update();
  }

  connectedCallback() {
    const btn = document.createElement("button");
    btn.textContent = "Download";
    btn.addEventListener("click", () => this._download());
    this._btn = btn;
    this.appendChild(btn);
    this._update();
  }

  private _update() {
    if (this._btn) this._btn.disabled = this._dataURL === null;
  }

  private _download() {
    if (!this._dataURL) return;
    const a = document.createElement("a");
    a.href = this._dataURL;
    a.download = "preview.png";
    a.click();
  }
}

customElements.define("download-button-element", DownloadButtonElement);

declare global {
  interface HTMLElementTagNameMap {
    "download-button-element": DownloadButtonElement;
  }
}
