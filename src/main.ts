import { generateMockImgElements } from "./mock-image";
import { createTile, getSelectedKeys } from "./tile";
import "./style.css";

const appContainer = document.querySelector<HTMLDivElement>("#app");

const imgs = await generateMockImgElements(50);
imgs.forEach((img, i) =>
  appContainer?.appendChild(createTile(img, String(i), "tiles")),
);

appContainer?.addEventListener("change", () => {
  const selectedKeys = getSelectedKeys("tiles");
  console.log(selectedKeys);
});
