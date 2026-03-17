import { init, update } from "./model";
import "./view/gallery";
import "./view/selection";
import "./view/preview";
import "./view/tabs";
import type { GalleryElement } from "./view/gallery";
import type { SelectionElement } from "./view/selection";
import type { PreviewElement } from "./view/preview";
import "./style.css";
import { GalleryEvent } from "./event";
import { images } from "./data";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const previewEl = document.querySelector<SelectionElement>("selection-element")!;
const previewModalEl = document.querySelector<PreviewElement>("preview-element")!;

let model = init();

const params = new URLSearchParams(window.location.search);
const selectedFromUrl = params.get("selected")?.split(",").filter(Boolean) ?? [];

document.addEventListener("gallerymsg", (event) => {
  const msg = event.detail;
  model = update(model, msg);
  galleryEl.model = model;
  previewEl.model = model;
  previewModalEl.model = model;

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
