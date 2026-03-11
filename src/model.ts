export type Image = { id: string; url: string };

export type Model = {
  images: Record<string, Image>;
  selected: string[];
  swapping: string | null;
  selectionLimit: number;
  previewOpen: boolean;
};

export type Msg =
  | { type: "ImageSelected"; id: string }
  | { type: "ImageDeselected"; id: string }
  | { type: "GotImages"; images: { id: string; url: string }[] }
  | { type: "ImageDropped"; id: string; index: number }
  | { type: "SwappingStarted"; id: string }
  | { type: "SwappingFinished"; id: string }
  | { type: "SwappingCancelled" }
  | { type: "PreviewOpened" }
  | { type: "PreviewClosed" };

export function init(selectionLimit = 5): Model {
  return { images: {}, selected: [], swapping: null, selectionLimit, previewOpen: false };
}

export function update(model: Model, msg: Msg): Model {
  switch (msg.type) {
    case "ImageSelected":
      if (model.selected.includes(msg.id)) return model;
      if (model.selectionLimit !== null && model.selected.length >= model.selectionLimit) return model;
      return { ...model, selected: [...model.selected, msg.id] };

    case "ImageDeselected":
      return { ...model, selected: model.selected.filter((id) => id !== msg.id) };

    case "GotImages": {
      const added: Record<string, Image> = {};
      for (const img of msg.images) added[img.id] = img;
      return { ...model, images: { ...model.images, ...added } };
    }

    case "ImageDropped": {
      const without = model.selected.filter((id) => id !== msg.id);
      const index = Math.max(0, Math.min(msg.index, without.length));
      const selected = [...without.slice(0, index), msg.id, ...without.slice(index)];
      return { ...model, selected };
    }

    case "SwappingStarted":
      return { ...model, swapping: msg.id };

    case "SwappingFinished": {
      if (model.swapping === null) return model;
      const swappingId = model.swapping;
      const selected = model.selected.map((id) => {
        if (id === swappingId) return msg.id;
        if (id === msg.id) return swappingId;
        return id;
      });
      return { ...model, selected, swapping: null };
    }

    case "SwappingCancelled":
      return { ...model, swapping: null };

    case "PreviewOpened":
      return { ...model, previewOpen: true };

    case "PreviewClosed":
      return { ...model, previewOpen: false };
  }
}
