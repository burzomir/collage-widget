import { generateMockImages } from "./mock-image";
import { init, update } from "./model";
import "./view/gallery";
import "./view/preview";
import type { GalleryElement } from "./view/gallery";
import type { PreviewElement } from "./view/preview";
import "./style.css";
import { GalleryEvent } from "./event";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const previewEl = document.querySelector<PreviewElement>("preview-element")!;

const urls = await generateMockImages(50);
const images = urls.map((url, i) => ({ id: String(i), url }));

let model = init();

document.addEventListener("gallerymsg", (event) => {
  const msg = event.detail;
  model = update(model, msg);
  galleryEl.model = model;
  previewEl.model = model;
});

document.dispatchEvent(new GalleryEvent({ type: "GotImages", images }));
