import { Tab } from "../model";
import { GalleryEvent } from "../event";

export class AppBarElement extends HTMLElement {
  private _buttons: Map<Tab, HTMLButtonElement> = new Map();
  private _selectedTab: Tab | null = null;

  get selectedTab(): Tab | null {
    return this._selectedTab;
  }

  set selectedTab(tab: Tab | null) {
    this._selectedTab = tab;
    this._updateSelected();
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
