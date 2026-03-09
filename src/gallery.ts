import { createTile, getSelectedKeys } from "./tile";

export function createGallery({
  imgs,
  onChange,
}: {
  imgs: HTMLImageElement[];
  onChange?: (keys: string[]) => void;
}): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.className = "gallery-container";

  const container = document.createElement("div");
  container.className = "gallery";

  imgs.forEach((img, i) => {
    container.appendChild(createTile({ img, key: String(i), name: "gallery" }));
  });

  container.addEventListener("change", () => {
    const selectedKeys = getSelectedKeys("gallery");
    onChange?.(selectedKeys);
  });

  wrapper.appendChild(container);
  return wrapper;
}
