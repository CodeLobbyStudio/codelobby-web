import { makeCloth, type Cloth } from './cloth';

/** What the page tells the thread the cloth is drawn on. */
export type ClothNews =
  | { canvas: OffscreenCanvas; still: boolean; width: number; height: number }
  | { call: 'fit' | 'move'; x: number; y: number }
  | { call: 'leave' }
  | { call: 'show'; shown: boolean };

/** What it answers: the first picture is there, or this browser cannot draw it here. */
export type ClothAnswer = 'drawn' | 'cannot';

const answer = (words: ClothAnswer) => self.postMessage(words);

let cloth: Cloth | undefined;

self.onmessage = ({ data }: MessageEvent<ClothNews>) => {
  if ('canvas' in data) {
    // Told a frame later: by then the picture is on its way to the screen.
    cloth = makeCloth(data.canvas, data.still, () =>
      requestAnimationFrame(() => answer('drawn')),
    );
    if (!cloth) answer('cannot');
    cloth?.fit(data.width, data.height);
  } else if (data.call === 'show') cloth?.show(data.shown);
  else if (data.call === 'leave') cloth?.leave();
  else cloth?.[data.call](data.x, data.y);
};
