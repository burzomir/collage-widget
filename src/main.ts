import { init, update, Tab } from "./model";
import "./view/gallery";
import "./view/selection";
import "./view/preview";
import "./view/tabs";
import "./view/appbar";
import type { GalleryElement } from "./view/gallery";
import type { SelectionElement } from "./view/selection";
import type { PreviewElement } from "./view/preview";
import type { TabGroupElement } from "./view/tabs";
import type { AppBarElement } from "./view/appbar";
import "./style.css";
import { GalleryEvent } from "./event";
import { images } from "./data";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const selectionEl = document.querySelector<SelectionElement>("selection-element")!;
const previewEl = document.querySelector<PreviewElement>("preview-element")!;
const tabGroupEl = document.querySelector<TabGroupElement>("tab-group-element")!;
const appBarEl = document.querySelector<AppBarElement>("appbar-element")!;

document.addEventListener("tabselected", (e) => {
  const tab = Object.values(Tab).find(t => t === e.detail.tabId);
  if (tab !== undefined) {
    document.dispatchEvent(new GalleryEvent({ type: "TabSelected", tab }));
  }
});

let model = init();

const params = new URLSearchParams(window.location.search);
const selectedFromUrl = params.get("selected")?.split(",").filter(Boolean) ?? [];

document.addEventListener("gallerymsg", (event) => {
  const msg = event.detail;
  model = update(model, msg);
  galleryEl.model = model;
  selectionEl.model = model;
  previewEl.model = model;
  tabGroupEl.selectedTab = model.selectedTab;
  appBarEl.selectedTab = model.selectedTab;

  const urlParams = new URLSearchParams(window.location.search);
  if (model.selected.length > 0) {
    urlParams.set("selected", model.selected.join(","));
  } else {
    urlParams.delete("selected");
  }
  window.history.replaceState(null, "", `?${urlParams}`);
});

document.dispatchEvent(new GalleryEvent({ type: "GotImages", images }));
for (const id of selectedFromUrl) {
  document.dispatchEvent(new GalleryEvent({ type: "ImageSelected", id }));
}
