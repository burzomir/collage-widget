import "./collage-widget";
import "./style.css";
import { images } from "./data";
import type { CollageWidgetElement } from "./collage-widget";

const widget = document.querySelector<CollageWidgetElement>("collage-widget")!;
widget.images = images;

const params = new URLSearchParams(window.location.search);
const selectedFromUrl =
  params.get("selected")?.split(",").filter(Boolean) ?? [];
widget.selected = selectedFromUrl;

widget.addEventListener("collagewidgetmsg", () => {
  const urlParams = new URLSearchParams(window.location.search);
  const selected = widget.selected;
  if (selected.length > 0) {
    urlParams.set("selected", selected.join(","));
  } else {
    urlParams.delete("selected");
  }
  window.history.replaceState(null, "", `?${urlParams}`);
});
