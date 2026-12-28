"""Turns what serve.mjs collected into the files the page uses.
python tools/still/finish.py <folder with the pictures>   needs opencv, pillow, numpy and ffmpeg"""
import subprocess
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

src, out = Path(sys.argv[1]), Path(__file__).parents[2] / "public" / "still"
out.mkdir(parents=True, exist_ok=True)
NAMES = ["wire", "coins", "key", "steps"]
# where each loop moves (left, top, right, bottom), and whether it plays back and forth from the still's own moment
LOOPS = {"wire": ((.52, 0, 1, 1), "swing"), "coins": ((.70, .74, 1, 1), "round"), "key": ((.55, 0, 1, 1), "swing"), "steps": ((.6, 0, 1, 1), "round")}
rng = np.random.default_rng(7)


def clean(path, h=4, size=None):
    img = cv2.imread(str(path))
    if size:
        img = cv2.resize(img, size, interpolation=cv2.INTER_AREA)
    img = cv2.fastNlMeansDenoisingColored(img, None, h, h, 5, 15)
    for _ in range(3):  # the big plain walls: even out what is left, and leave every real edge alone
        img = cv2.bilateralFilter(np.float32(img), 21, 9, 11)  # in floats, or the smooth walls turn into steps
    return img


def grain(img, amount=2.4):  # a trace of film grain, which also keeps the smooth walls from banding
    return np.clip(img + rng.normal(0, amount, img.shape[:2])[..., None], 0, 255).astype(np.uint8)


def save(img, name):
    Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB)).save(out / f"{name}.webp", quality=88, method=6)


for n in NAMES:
    for kind in ("true", "said"):
        for tall in ("", "-tall"):
            f = src / f"{n}-{kind}{tall}.png"
            if f.exists() and not (out / f"{f.stem}.webp").exists():
                save(grain(clean(f)), f.stem)
                print(f.stem, (out / f"{f.stem}.webp").stat().st_size // 1000, "kB", flush=True)

for n, ((x0, y0, x1, y1), mode) in LOOPS.items():
    frames = sorted(src.glob(f"f-{n}-*.png"))
    want = {"wire": 24, "coins": 36, "key": 24, "steps": 48}[n]
    if len(frames) < want or (out / f"{n}.mp4").exists():
        continue
    W, H = 1440, 900
    base = np.clip(cv2.resize(clean(src / f"{n}-true.png"), (W, H), interpolation=cv2.INTER_AREA), 0, 255)
    a, t, b, d = round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)
    mask = np.ones((d - t, b - a, 1), np.float32)
    soft = np.linspace(0, 1, 48, dtype=np.float32)
    mask[:, :48] *= soft[None, :, None]
    if t:
        mask[:48] *= soft[:, None, None]

    def part(f):  # only the moving part is cleaned: a whole frame each time would take minutes
        img = cv2.fastNlMeansDenoisingColored(cv2.imread(str(f))[t:d, a:b], None, 5, 5, 5, 11)
        return cv2.bilateralFilter(np.float32(img), 13, 9, 7)

    if n == "steps":
        # the still has the ball in it, so its own part of the picture comes from a frame where the ball is out of sight
        base[t:d, a:b] = base[t:d, a:b] * (1 - mask) + part(frames[-1]) * mask
    still = rng.normal(0, 1.8, (H, W, 1)).astype(np.float32)  # the same grain in every frame: it hides steps and never flickers
    back = np.clip(base + still, 0, 255).astype(np.uint8)
    parts = [np.clip(base[t:d, a:b] * (1 - mask) + part(f) * mask + still[t:d, a:b], 0, 255).astype(np.uint8) for f in frames]
    k = 12 if n == "wire" else 23
    turns = list(range(k, 24)) + list(range(23, -1, -1)) + list(range(k)) if mode == "swing" else range(len(parts))
    film = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "24", "-i", "-", "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-c:v", "libx264", "-crf", "22", "-preset", "slow", "-threads", "2", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-movflags", "+faststart", "-an", str(out / f"{n}.mp4")], stdin=subprocess.PIPE)
    for i in turns:
        back[t:d, a:b] = parts[i]
        film.stdin.write(back.tobytes())
    film.stdin.close()
    if film.wait():
        raise SystemExit("ffmpeg failed")
    print(n, len(turns), "frames", (out / f"{n}.mp4").stat().st_size // 1000, "kB", flush=True)

# the gallery: every picture small, the wall behind it with the thing taken out, and the outline of the thing;
# one under the other in a file each (true 1-4, said 5-8, then the portrait)
order = [f"{n}-{k}" for k in ("true", "said") for n in NAMES]
if all((src / f"{o}.png").exists() and (src / f"m-{o}.png").exists() for o in order) and not (out / "gallery.webp").exists():
    size, half = (1024, 640), (512, 320)
    pics = [grain(clean(src / f"{o}.png", 3, size), 1.4) for o in order]
    masks = [cv2.imread(str(src / f"m-{o}.png"), 0) for o in order]
    backs = []
    for p, m in zip(pics, masks):
        hole = cv2.dilate((cv2.resize(m, half) > 8).astype(np.uint8), np.ones((9, 9), np.uint8))
        b = cv2.inpaint(cv2.resize(p, half, interpolation=cv2.INTER_AREA), hole, 7, cv2.INPAINT_TELEA)
        soft = cv2.GaussianBlur(np.float32(hole), (0, 0), 6)[..., None]
        backs.append(np.uint8(b * (1 - soft) + cv2.GaussianBlur(b, (0, 0), 9) * soft))
    cut = Image.open(out.parent / "images" / "naman-cut.webp")
    cut = cut.resize((round(cut.width * 620 / cut.height), 620), Image.LANCZOS)
    yy, xx = np.mgrid[0:640, 0:1024]
    glow = np.clip(1 - np.hypot((xx - 560) / 620, (yy - 270) / 520), 0, 1)[..., None]
    wall = Image.fromarray((np.array([110, 10, 28]) * (1 - glow) + np.array([206, 36, 64]) * glow).astype(np.uint8))
    bgr = lambda im: cv2.cvtColor(np.asarray(im.convert("RGB")), cv2.COLOR_RGB2BGR)
    backs.append(cv2.resize(bgr(wall), half))
    front = wall.convert("RGBA")
    at = (512 - cut.width // 2, 20)
    front.alpha_composite(cut, at)
    pics.append(bgr(front))
    line = Image.new("L", size, 0)
    line.paste(cut.getchannel("A"), at)
    masks.append(np.asarray(line))
    for name, stack in (("gallery", pics), ("gallery-back", backs), ("gallery-mask", masks)):
        a = np.vstack(stack)
        Image.fromarray(a if a.ndim == 2 else cv2.cvtColor(a, cv2.COLOR_BGR2RGB)).save(out / f"{name}.webp", quality=82, method=6)
        print(name, (out / f"{name}.webp").stat().st_size // 1000, "kB")
