import type { Image, Msg, Tab } from "./model";

export class CollageWidgetEvent extends CustomEvent<Msg> {
  constructor(msg: Msg) {
    super("collagewidgetmsg", { detail: msg, bubbles: true });
  }
}

declare global {
  interface HTMLElementEventMap {
    collagewidgetmsg: CollageWidgetEvent;
  }
  interface DocumentEventMap {
    collagewidgetmsg: CollageWidgetEvent;
  }
  interface WindowEventMap {
    collagewidgetmsg: CollageWidgetEvent;
  }
}

export const imageSelected = (id: string) => new CollageWidgetEvent({ type: "ImageSelected", id });
export const imageDeselected = (id: string) => new CollageWidgetEvent({ type: "ImageDeselected", id });
export const gotImages = (images: Image[]) => new CollageWidgetEvent({ type: "GotImages", images });
export const reorderingStarted = (id: string) => new CollageWidgetEvent({ type: "ReorderingStarted", id });
export const reorderingStopped = (index: number) => new CollageWidgetEvent({ type: "ReorderingStopped", index });
export const reorderingCancelled = () => new CollageWidgetEvent({ type: "ReorderingCancelled" });
export const swappingStarted = (id: string) => new CollageWidgetEvent({ type: "SwappingStarted", id });
export const swappingFinished = (id: string) => new CollageWidgetEvent({ type: "SwappingFinished", id });
export const swappingCancelled = () => new CollageWidgetEvent({ type: "SwappingCancelled" });
export const tabSelected = (tab: Tab) => new CollageWidgetEvent({ type: "TabSelected", tab });
export const gotPreview = (dataURL: string | null) => new CollageWidgetEvent({ type: "GotPreview", dataURL });
