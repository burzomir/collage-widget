import { init, update } from "./model";
import "./view/gallery";
import "./view/selection";
import "./view/preview-element";
import type { GalleryElement } from "./view/gallery";
import type { SelectionElement } from "./view/selection";
import type { PreviewModalElement } from "./view/preview-element";
import "./style.css";
import { GalleryEvent } from "./event";
import { images } from "./data";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const previewEl = document.querySelector<SelectionElement>("selection-element")!;
const previewModalEl = document.querySelector<PreviewModalElement>("preview-element")!;

let model = init();

document.addEventListener("gallerymsg", (event) => {
  const msg = event.detail;
  model = update(model, msg);
  galleryEl.model = model;
  previewEl.model = model;
  previewModalEl.model = model;
});

document.dispatchEvent(new GalleryEvent({ type: "GotImages", images }));
