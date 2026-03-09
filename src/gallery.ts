import { createTile } from "./tile";

export function createGallery({
  imgs,
  onChange,
  selectLimit,
}: {
  imgs: HTMLImageElement[];
  onChange?: (keys: string[]) => void;
  selectLimit: number;
}): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.className = "gallery-container";

  const container = document.createElement("div");
  container.className = "gallery";

  const selected = new Set<string>();
  const checkboxes: HTMLInputElement[] = [];

  imgs.forEach((img, i) => {
    const key = String(i);
    const tile = createTile({
      img,
      key,
      name: "gallery",
      onChange: (k, checked) => {
        if (checked) selected.add(k);
        else selected.delete(k);
        if (selectLimit !== undefined) {
          const limitReached = selected.size >= selectLimit;
          checkboxes.forEach((cb) => {
            if (!cb.checked) cb.disabled = limitReached;
          });
        }
        onChange?.(Array.from(selected));
      },
    });
    checkboxes.push(tile.querySelector<HTMLInputElement>("input.tile__checkbox")!);
    container.appendChild(tile);
  });

  wrapper.appendChild(container);
  return wrapper;
}
