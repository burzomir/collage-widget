import { Tab } from "../model";
import type { Model } from "../model";
import { GalleryEvent } from "../event";
import "./download-button";
import type { DownloadButtonElement } from "./download-button";

export class AppBarElement extends HTMLElement {
  private _buttons: Map<Tab, HTMLButtonElement> = new Map();
  private _selectedTab: Tab | null = null;
  private _downloadBtn: DownloadButtonElement | null = null;

  set model(model: Model) {
    this._selectedTab = model.selectedTab;
    this._updateSelected();
    if (this._downloadBtn) this._downloadBtn.model = model;
  }

  connectedCallback() {
    this.render();
  }

  private render(): void {
    for (const tab of Object.values(Tab)) {
      const btn = document.createElement("button");
      btn.id = `appbar-${tab}`;
      btn.textContent = tab.charAt(0).toUpperCase() + tab.slice(1);
      btn.setAttribute("aria-selected", "false");
      btn.addEventListener("click", () => {
        document.dispatchEvent(new GalleryEvent({ type: "TabSelected", tab }));
      });
      this._buttons.set(tab, btn);
      this.appendChild(btn);
    }
    this._updateSelected();

    const separator = document.createElement("span");
    separator.className = "appbar-separator";
    this.appendChild(separator);

    const downloadBtn = document.createElement("download-button-element");
    this._downloadBtn = downloadBtn;
    this.appendChild(downloadBtn);
  }

  private _updateSelected(): void {
    for (const [id, btn] of this._buttons) {
      btn.setAttribute("aria-selected", String(id === this._selectedTab));
    }
  }
}

customElements.define("appbar-element", AppBarElement);

declare global {
  interface HTMLElementTagNameMap {
    "appbar-element": AppBarElement;
  }
}
