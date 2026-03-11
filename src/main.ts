import { generateMockImgElements } from "./mock-image";
import { createGallery } from "./gallery";
import { createPreview } from "./preview";
import "./style.css";

const appContainer = document.querySelector<HTMLDivElement>("#app");

const imgs = await generateMockImgElements(50);

const { element: preview, update: updatePreview } = createPreview({
  imgs,
  onDeselect: (key) => {
    const checkbox = gallery.querySelector<HTMLInputElement>(
      `input.tile__checkbox[value="${key}"]`
    );
    if (checkbox) {
      checkbox.checked = false;
      checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    }
  },
});
const gallery = createGallery({
  imgs,
  selectLimit: 5,
  onChange: (keys) => updatePreview(keys),
});

appContainer?.appendChild(preview);
appContainer?.appendChild(gallery);
