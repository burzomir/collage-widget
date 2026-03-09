export function randomSize(): number {
  return Math.floor(Math.random() * 901) + 100;
}

export function mockImage(
  ctx: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number
): void {
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  const text = `${width}x${height}`;
  ctx.font = "20px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, width / 2, height / 2);
}

export function renderToDataUrl(
  draw: (ctx: OffscreenCanvasRenderingContext2D) => void,
  width: number,
  height: number
): Promise<string> {
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d")!;
  draw(ctx);
  return canvas.convertToBlob().then(
    (blob) =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      })
  );
}

export async function generateMockImgElements(n: number): Promise<HTMLImageElement[]> {
  const urls = await generateMockImages(n);
  return urls.map((src) => {
    const img = document.createElement("img");
    img.src = src;
    return img;
  });
}

export function generateMockImages(n: number): Promise<string[]> {
  return Promise.all(
    Array.from({ length: n }, () => {
      const width = randomSize();
      const height = randomSize();
      return renderToDataUrl((ctx) => mockImage(ctx, width, height), width, height);
    })
  );
}
