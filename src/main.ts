import { init, update } from "./model";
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
import "./style.css";
import { GalleryEvent } from "./event";
import { images } from "./data";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const selectionEl =
  document.querySelector<SelectionElement>("selection-element")!;
const previewEl = document.querySelector<PreviewElement>("preview-element")!;
const appBarEl = document.querySelector<AppBarElement>("appbar-element")!;
const previewRendererEl = document.querySelector<PreviewRendererElement>(
  "preview-renderer-element",
)!;

let model = init();

const params = new URLSearchParams(window.location.search);
const selectedFromUrl =
  params.get("selected")?.split(",").filter(Boolean) ?? [];

document.addEventListener("gallerymsg", (event) => {
  const msg = event.detail;
  model = update(model, msg);
  galleryEl.model = model;
  selectionEl.model = model;
  previewEl.model = model;
  previewRendererEl.model = model;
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
