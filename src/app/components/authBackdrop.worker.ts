import { lightPainter } from './authLight';

/** What the page tells the thread the sign-in screens' light is drawn on. */
export type BackdropNews =
  | { id: number; canvas: OffscreenCanvas }
  | { id: number; width: number; height: number; viewportWidth: number }
  | { id: number; drop: true };

const canvases = new Map<number, OffscreenCanvas>();

self.onmessage = ({ data }: MessageEvent<BackdropNews>) => {
  if ('canvas' in data) canvases.set(data.id, data.canvas);
  else if ('drop' in data) canvases.delete(data.id);
  else {
    const canvas = canvases.get(data.id);
    const context = canvas?.getContext('2d', { alpha: false });
    if (!canvas || !context) return;
    const light = lightPainter(data.width, data.height, data.viewportWidth);
    light.more(() => false);
    // Sized and filled in one go: the canvas shows its previous picture until this one is whole.
    canvas.width = data.width;
    canvas.height = data.height;
    context.putImageData(
      new ImageData(light.data, data.width, data.height),
      0,
      0,
    );
  }
};
