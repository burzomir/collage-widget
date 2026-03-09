export function createPreview({ imgs }: { imgs: HTMLImageElement[] }): {
  element: HTMLDivElement;
  update: (keys: string[]) => void;
} {
  const container = document.createElement("div");
  container.className = "preview";

  function update(keys: string[]) {
    container.innerHTML = "";
    keys.forEach((key) => {
      const img = imgs[Number(key)];
      if (!img) return;
      const clone = img.cloneNode() as HTMLImageElement;
      clone.className = "preview__img";
      container.appendChild(clone);
    });
  }

  return { element: container, update };
}
