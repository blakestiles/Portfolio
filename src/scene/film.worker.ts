import { paintPicture, PICTURE } from './pictures';

/** Draws the moving frames of a project's drawing away from the page, which only has to show them. */
const canvas = new OffscreenCanvas(PICTURE.width, PICTURE.height);

self.onmessage = ({ data: { id, t, width, height } }: MessageEvent<{ id: string; t: number; width: number; height: number }>) => {
  if (canvas.width !== width) Object.assign(canvas, { width, height });
  paintPicture(canvas, id, t);
  const frame = canvas.transferToImageBitmap();
  self.postMessage({ frame, id }, { transfer: [frame] });
};
