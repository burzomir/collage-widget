import { generateMockImgElements } from "./mock-image";
import "./style.css";

const appContainer = document.querySelector<HTMLDivElement>("#app");

for (const img of await generateMockImgElements(50)) {
  appContainer?.append(img);
}
