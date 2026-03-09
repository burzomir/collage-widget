import { generateMockImgElements } from "./mock-image";
import { createGallery } from "./gallery";
import "./style.css";

const appContainer = document.querySelector<HTMLDivElement>("#app");

const imgs = await generateMockImgElements(50);
const gallery = createGallery(imgs, (keys) => console.log(keys));
appContainer?.appendChild(gallery);
