export class TabElement extends HTMLElement {}
customElements.define("tab-element", TabElement);

export class TabTitleElement extends HTMLElement {}
customElements.define("tab-title-element", TabTitleElement);

export class TabContentElement extends HTMLElement {}
customElements.define("tab-content-element", TabContentElement);

export class TabGroupElement extends HTMLElement {
  private _selectedTab: string | null = null;
  private _tabBar: HTMLDivElement | null = null;
  private _tabContent: HTMLDivElement | null = null;

  get selectedTab(): string | null {
    return this._selectedTab;
  }

  set selectedTab(id: string | null) {
    this._selectedTab = id;
    this.updateVisibility();
  }

  connectedCallback() {
    this.render();
  }

  private render(): void {
    if (this._tabBar) return; // already initialised

    this._tabBar = document.createElement("div");
    this._tabBar.className = "tab-bar";

    this._tabContent = document.createElement("div");
    this._tabContent.className = "tab-content";

    const tabs = Array.from(this.querySelectorAll<TabElement>(":scope > tab-element"));

    for (const tab of tabs) {
      const id = tab.id;
      const title = tab.querySelector("tab-title-element")?.textContent ?? id;

      const btn = document.createElement("button");
      btn.id = id;
      btn.textContent = title;
      btn.addEventListener("click", () => {
        this.dispatchEvent(
          new CustomEvent("tabselected", {
            detail: { tabId: id },
            bubbles: true,
          })
        );
      });
      this._tabBar.appendChild(btn);

      const contentEl = tab.querySelector("tab-content-element");
      if (contentEl) {
        let child = contentEl.firstElementChild as HTMLElement | null;
        while (child) {
          const next = child.nextElementSibling as HTMLElement | null;
          child.dataset.tabId = id;
          this._tabContent.appendChild(child);
          child = next;
        }
      }

      tab.remove();
    }

    this.appendChild(this._tabBar);
    this.appendChild(this._tabContent);
    this.updateVisibility();
  }

  private updateVisibility(): void {
    if (!this._tabBar || !this._tabContent) return;
    for (const btn of this._tabBar.querySelectorAll<HTMLButtonElement>("button")) {
      btn.setAttribute("aria-selected", String(btn.id === this._selectedTab));
    }
    for (const el of this._tabContent.querySelectorAll<HTMLElement>(":scope > [data-tab-id]")) {
      el.style.display = this._selectedTab === el.dataset.tabId ? "" : "none";
    }
  }
}
customElements.define("tab-group-element", TabGroupElement);

declare global {
  interface HTMLElementTagNameMap {
    "tab-group-element": TabGroupElement;
    "tab-element": TabElement;
    "tab-title-element": TabTitleElement;
    "tab-content-element": TabContentElement;
  }
  interface HTMLElementEventMap {
    tabselected: CustomEvent<{ tabId: string }>;
  }
  interface DocumentEventMap {
    tabselected: CustomEvent<{ tabId: string }>;
  }
  interface WindowEventMap {
    tabselected: CustomEvent<{ tabId: string }>;
  }
}
