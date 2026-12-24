// Pictures of a scene, taken from the scene itself, for browsers that can't or won't draw it live.
// Returns draw(t), with t from 0 to 1. Frames load coarse to fine, so something is there early.
export function film(canvas, name, count) {
  const g = canvas.getContext('2d'), frames = [];
  let at = 0;
  const draw = (t = at) => {
    at = t;
    const x = t * (count - 1);
    let best = null;
    frames.forEach((im, i) => { if (!best || Math.abs(i - x) < Math.abs(best.i - x)) best = { im, i }; });
    if (!best) return;
    const w = (canvas.width = canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)), h = (canvas.height = w * (canvas.clientHeight / canvas.clientWidth));
    // framed as the camera frames it: the full width, or on a very wide screen the middle 37% of the height
    const { im } = best, s = Math.min(w / im.width, h / im.height / 0.374), dw = im.width * s, dh = im.height * s, x0 = (w - dw) / 2, y0 = (h - dh) / 2;
    g.drawImage(im, x0, y0, dw, dh);
    if (y0 <= 0) return;
    // on a tall screen the rods run on past the picture, so its first and last rows are stretched to the edges
    g.drawImage(im, 0, 0, im.width, 1, x0, 0, dw, y0 + 1);
    g.drawImage(im, 0, im.height - 1, im.width, 1, x0, y0 + dh - 1, dw, y0 + 1);
  };
  [4, 2, 1].forEach((step) => {
    for (let i = 0; i < count; i += step) {
      if (step < 4 && i % (step * 2) === 0) continue;
      const im = new Image();
      im.onload = () => { frames[i] = im; draw(); };
      im.src = `/film/${name}-${String(i).padStart(2, '0')}.webp`;
    }
  });
  new ResizeObserver(() => draw()).observe(canvas);
  return draw;
}
