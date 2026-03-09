import { createTile, getSelectedKeys } from "./tile";

export function createGallery(
  imgs: HTMLImageElement[],
  onChange?: (keys: string[]) => void,
): HTMLDivElement {
  const container = document.createElement("div");
  container.className = "gallery";

  imgs.forEach((img, i) => {
    container.appendChild(createTile(img, String(i), "gallery"));
  });

  container.addEventListener("change", () => {
    const selectedKeys = getSelectedKeys("gallery");
    onChange?.(selectedKeys);
  });

  return container;
}
