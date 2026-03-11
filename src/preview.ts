export function createPreview({
  imgs,
  onDeselect,
}: {
  imgs: HTMLImageElement[];
  onDeselect: (key: string) => void;
}): {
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

      const wrapper = document.createElement("div");
      wrapper.className = "preview__item";

      const clone = img.cloneNode() as HTMLImageElement;
      clone.className = "preview__img";

      const btn = document.createElement("button");
      btn.className = "preview__remove";
      btn.textContent = "✕";
      btn.addEventListener("click", () => onDeselect(key));

      wrapper.appendChild(clone);
      wrapper.appendChild(btn);
      container.appendChild(wrapper);
    });
  }

  return { element: container, update };
}
