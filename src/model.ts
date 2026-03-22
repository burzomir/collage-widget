export type Image = { id: string; url: string; label: string; description: string };

export enum Tab {
  Gallery = "gallery",
  Preview = "preview",
}

export type Model = {
  images: Record<string, Image>;
  selected: string[];
  swapping: { key: string; tab: Tab } | null;
  reordering: string | null;
  selectionLimit: number;
  selectedTab: Tab;
  previewDataURL: string | null;
};

export type Msg =
  | { type: "ImageSelected"; id: string }
  | { type: "ImageDeselected"; id: string }
  | { type: "GotImages"; images: Image[] }
  | { type: "ReorderingStarted"; id: string }
  | { type: "ReorderingStopped"; index: number }
  | { type: "ReorderingCancelled" }
  | { type: "SwappingStarted"; id: string }
  | { type: "SwappingFinished"; id: string }
  | { type: "SwappingCancelled" }
  | { type: "TabSelected"; tab: Tab }
  | { type: "GotPreview"; dataURL: string | null };

export function init(selectionLimit = 5): Model {
  return {
    images: {},
    selected: [],
    swapping: null,
    reordering: null,
    selectionLimit,
    selectedTab: Tab.Gallery,
    previewDataURL: null,
  };
}

export function update(model: Model, msg: Msg): Model {
  switch (msg.type) {
    case "ImageSelected":
      if (model.selected.includes(msg.id)) return model;
      if (
        model.selectionLimit !== null &&
        model.selected.length >= model.selectionLimit
      )
        return model;
      return { ...model, selected: [...model.selected, msg.id] };

    case "ImageDeselected":
      return {
        ...model,
        selected: model.selected.filter((id) => id !== msg.id),
      };

    case "GotImages": {
      const added: Record<string, Image> = {};
      for (const img of msg.images) added[img.id] = img;
      return { ...model, images: { ...model.images, ...added } };
    }

    case "ReorderingStarted":
      return { ...model, reordering: msg.id };

    case "ReorderingStopped": {
      if (model.reordering === null) return model;
      const id = model.reordering;
      const without = model.selected.filter((i) => i !== id);
      const index = Math.max(0, Math.min(msg.index, without.length));
      const selected = [...without.slice(0, index), id, ...without.slice(index)];
      return { ...model, selected, reordering: null };
    }

    case "ReorderingCancelled":
      return { ...model, reordering: null };

    case "SwappingStarted":
      return {
        ...model,
        swapping: { key: msg.id, tab: model.selectedTab },
        selectedTab: Tab.Gallery,
      };

    case "SwappingFinished": {
      if (model.swapping === null) return model;
      const swappingId = model.swapping.key;
      const originTab = model.swapping.tab;
      const selected = model.selected.map((id) => {
        if (id === swappingId) return msg.id;
        if (id === msg.id) return swappingId;
        return id;
      });
      return { ...model, selected, swapping: null, selectedTab: originTab };
    }

    case "SwappingCancelled":
      return {
        ...model,
        swapping: null,
        selectedTab: model.swapping?.tab ?? model.selectedTab,
      };

    case "TabSelected":
      return { ...model, selectedTab: msg.tab };

    case "GotPreview":
      return { ...model, previewDataURL: msg.dataURL };
  }
}
