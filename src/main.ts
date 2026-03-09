import { generateMockImgElements } from "./mock-image";
import { createGallery } from "./gallery";
import { createPreview } from "./preview";
import "./style.css";

const appContainer = document.querySelector<HTMLDivElement>("#app");

const imgs = await generateMockImgElements(50);

const { element: preview, update: updatePreview } = createPreview({ imgs });
const gallery = createGallery({
  imgs,
  selectLimit: 5,
  onChange: (keys) => updatePreview(keys),
});

appContainer?.appendChild(preview);
appContainer?.appendChild(gallery);
