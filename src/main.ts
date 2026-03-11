import { generateMockImages } from "./mock-image";
import { init, update } from "./model";
import "./view/gallery";
import "./view/preview";
import type { GalleryElement } from "./view/gallery";
import type { PreviewElement } from "./view/preview";
import "./style.css";

const galleryEl = document.querySelector<GalleryElement>("gallery-element")!;
const previewEl = document.querySelector<PreviewElement>("preview-element")!;

const urls = await generateMockImages(50);
const images = urls.map((url, i) => ({ id: String(i), url }));

const model = update(init(), { type: "GotImages", images });

galleryEl.model = model;
previewEl.model = model;
