"""Make mobile app-icon corners transparent / navy-filled for web favicons."""

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "apps" / "mobile" / "assets" / "app-icon.png"
PUBLIC = ROOT / "apps" / "web" / "public"
APP = ROOT / "apps" / "web" / "app"


def is_corner_white(r: int, g: int, b: int, a: int) -> bool:
    if a < 16:
        return True
    # Near-white / light gray leftover from the squircle export
    return r > 220 and g > 220 and b > 220 and min(r, g, b) > 200


def sample_navy(im: Image.Image) -> tuple[int, int, int, int]:
    w, h = im.size
    # Just inside the rounded edge on the left midline
    return im.getpixel((max(8, w // 18), h // 2))


def with_transparent_corners(src: Image.Image) -> Image.Image:
    im = src.convert("RGBA")
    px = im.load()
    w, h = im.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_corner_white(r, g, b, a):
                px[x, y] = (r, g, b, 0)
    return im


def with_navy_corners(src: Image.Image, navy: tuple[int, int, int, int]) -> Image.Image:
    im = src.convert("RGBA")
    px = im.load()
    w, h = im.size
    fill = (navy[0], navy[1], navy[2], 255)
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if is_corner_white(r, g, b, a):
                px[x, y] = fill
    return im


def resize(im: Image.Image, size: int) -> Image.Image:
    return im.resize((size, size), Image.Resampling.LANCZOS)


def save_png(im: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    im.save(path, format="PNG", optimize=True)


def main() -> None:
    src = Image.open(SRC).convert("RGBA")
    navy = sample_navy(src)
    print("source", SRC, src.size, "navy", navy)

    transparent = with_transparent_corners(src)
    opaque = with_navy_corners(src, navy)

    # Tab / favicon: transparent corners so dark browser chrome does not show white.
    save_png(resize(transparent, 32), PUBLIC / "favicon.png")
    save_png(resize(transparent, 32), APP / "icon.png")
    save_png(resize(transparent, 192), PUBLIC / "icon-192x192.png")
    save_png(resize(transparent, 512), PUBLIC / "icon-512x512.png")

    ico_sizes = [16, 24, 32, 48]
    ico_images = [resize(transparent, s) for s in ico_sizes]
    (PUBLIC / "favicon.ico").parent.mkdir(parents=True, exist_ok=True)
    ico_images[0].save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(s, s) for s in ico_sizes],
        append_images=ico_images[1:],
    )
    ico_images[0].save(
        APP / "favicon.ico",
        format="ICO",
        sizes=[(s, s) for s in ico_sizes],
        append_images=ico_images[1:],
    )

    # Apple / maskable: opaque full square (OS applies its own mask).
    save_png(resize(opaque, 180), PUBLIC / "apple-touch-icon.png")
    save_png(resize(opaque, 180), APP / "apple-icon.png")
    save_png(resize(opaque, 512), PUBLIC / "icon-512x512-maskable.png")

    print("wrote favicons with transparent corners + opaque apple/maskable variants")


if __name__ == "__main__":
    main()
