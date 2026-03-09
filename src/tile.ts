export function createTile({
  img,
  key,
  name,
  onChange,
}: {
  img: HTMLImageElement;
  key: string;
  name: string;
  onChange?: (key: string, checked: boolean) => void;
}): HTMLLabelElement {
  const label = document.createElement("label");
  label.className = "tile";

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "tile__checkbox";
  checkbox.name = name;
  checkbox.value = key;

  if (onChange) {
    checkbox.addEventListener("change", () => {
      onChange(key, checkbox.checked);
    });
  }

  const checkmark = document.createElement("span");
  checkmark.className = "tile__checkmark";
  checkmark.textContent = "✓";

  label.appendChild(checkbox);
  label.appendChild(img);
  label.appendChild(checkmark);

  return label;
}

export function getSelectedKeys(name: string): string[] {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(
      `input.tile__checkbox[name="${name}"]:checked`,
    ),
  ).map((cb) => cb.value);
}
