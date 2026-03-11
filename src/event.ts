import type { Msg } from "./model";

export class GalleryEvent extends CustomEvent<Msg> {
  constructor(msg: Msg) {
    super("gallerymsg", { detail: msg });
  }
}

declare global {
  interface HTMLElementEventMap {
    gallerymsg: GalleryEvent;
  }
  interface DocumentEventMap {
    gallerymsg: GalleryEvent;
  }
  interface WindowEventMap {
    gallerymsg: GalleryEvent;
  }
}
