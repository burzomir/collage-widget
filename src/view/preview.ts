import { Tab, type Model } from "../model";

export class PreviewElement extends HTMLElement {
  private img: HTMLImageElement;

  constructor() {
    super();
    this.img = document.createElement("img");
    this.img.style.cssText = "width:100%;height:100%;object-fit:contain;display:block;";
    this.appendChild(this.img);
  }

  set model(value: Model) {
    this.style.display = value.selectedTab !== Tab.Preview ? "none" : "block";
    this.img.src = value.previewDataURL ?? "";
  }
}

customElements.define("preview-element", PreviewElement);

declare global {
  interface HTMLElementTagNameMap {
    "preview-element": PreviewElement;
  }
}
