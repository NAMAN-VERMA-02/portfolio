// Pictures of a scene, taken from the scene itself, for browsers that can't or won't draw it live.
// Returns draw(t), with t from 0 to 1. Frames load coarse to fine, so something is there early. `place` says how a picture
// of w by h sits in a canvas of W by H: it returns the scale, and whether the picture is stretched on past its top and bottom.
export const cover = (w, h, W, H) => ({ s: Math.max(W / w, H / h) });

export function film(canvas, name, count, place) {
  const g = canvas.getContext('2d'), frames = [];
  let at = 0, shown = '';
  const nearest = (x) => frames.reduce((best, im, i) => (best < 0 || Math.abs(i - x) < Math.abs(best - x) ? i : best), -1);
  const draw = (t = at) => {
    const moving = Math.abs(t - at) > 1e-5; // two pictures are only mixed on the move; at rest it would look like a double image
    at = t;
    const x = t * (count - 1), a = nearest(x), next = moving && frames[a + 1] && x > a ? Math.min(1, Math.max(0, (x - a - 0.25) / 0.5)) : 0;
    if (a < 0) return;
    const w = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5)), h = Math.round((w * canvas.clientHeight) / canvas.clientWidth), key = `${a} ${next.toFixed(2)} ${w} ${h}`;
    if (!w || key === shown) return;
    shown = key;
    canvas.width = w;
    canvas.height = h;
    const put = (im) => {
      const { s, stretch } = place(im.width, im.height, w, h), dw = im.width * s, dh = im.height * s, x0 = (w - dw) / 2, y0 = (h - dh) / 2;
      g.drawImage(im, x0, y0, dw, dh);
      if (!stretch || y0 <= 0) return;
      g.drawImage(im, 0, 0, im.width, 1, x0, 0, dw, y0 + 1);
      g.drawImage(im, 0, im.height - 1, im.width, 1, x0, y0 + dh - 1, dw, y0 + 1);
    };
    put(frames[a]);
    if (!next) return;
    g.globalAlpha = next;
    put(frames[a + 1]);
    g.globalAlpha = 1;
  };
  [16, 8, 4, 2, 1].forEach((step) => {
    for (let i = 0; i < count; i += step) {
      if (step < 16 && i % (step * 2) === 0) continue;
      const im = new Image();
      im.onload = () => { frames[i] = im; draw(); };
      im.src = `/film/${name}-${String(i).padStart(2, '0')}.webp`;
    }
  });
  new ResizeObserver(() => draw()).observe(canvas);
  return draw;
}
