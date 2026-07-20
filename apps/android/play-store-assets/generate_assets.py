from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont


OUT = Path(__file__).parent


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    family = "segoeuib.ttf" if bold else "segoeui.ttf"
    return ImageFont.truetype(f"C:/Windows/Fonts/{family}", size=size)


def gradient(size: tuple[int, int], start: tuple[int, int, int], end: tuple[int, int, int]) -> Image.Image:
    width, height = size
    image = Image.new("RGB", size)
    pixels = image.load()
    denominator = max(width + height - 2, 1)
    for y in range(height):
        for x in range(width):
            t = (x + y) / denominator
            pixels[x, y] = tuple(round(a + (b - a) * t) for a, b in zip(start, end))
    return image


# Tapiz LMS "L" mark (web EcosystemLogoMark variant="lms", 48-unit grid,
# redrawn 2026-07-20 — replaces the old bar+centered-stem "T" glyph, which
# read as a religious cross): ink bar "M18,8 V34 H36" stroke-width 9
# round-cap/join, accent diagonal flick "M30,14 L40,24" stroke-width 9
# round-cap. The two strokes never overlap, so no halo is needed.
def draw_logo(draw: ImageDraw.ImageDraw, center: tuple[int, int], scale: float, bar_color: str = "#FFFFFF", accent_color: str | None = None) -> None:
    cx, cy = center
    # Glyph bbox on the 48-grid spans roughly x[18,40] y[8,34] -> centre ~ (29, 21).
    origin_x = cx - round(29 * scale)
    origin_y = cy - round(21 * scale)

    def p(x: float, y: float) -> tuple[float, float]:
        return (origin_x + x * scale, origin_y + y * scale)

    stroke_w = round(9 * scale)

    def stroke(points: list[tuple[float, float]], color: str) -> None:
        draw.line(points, fill=color, width=stroke_w, joint="curve")
        r = stroke_w / 2
        for point in points:
            draw.ellipse((point[0] - r, point[1] - r, point[0] + r, point[1] + r), fill=color)

    stroke([p(18, 8), p(18, 34), p(36, 34)], bar_color)
    stroke([p(30, 14), p(40, 24)], accent_color or bar_color)


# Niti "solid" tone: flat light tile (#F6F4FA) + ink bar (#221C30) + brand
# accent (#5B74E8) — matches the real app launcher icon (ic_launcher_foreground/
# background.xml), not a dark decorative gradient. This is what belongs on the
# Play Store listing icon per the design system's tone convention (see
# _local/reference/logo-icon-system.md, "solid" tone = app icons/favicons).
TILE_BG = "#F6F4FA"
INK = "#221C30"
ACCENT = "#5B74E8"


def create_icon() -> None:
    icon = Image.new("RGB", (512, 512), TILE_BG)
    draw_logo(ImageDraw.Draw(icon), (256, 256), 5.6, INK, ACCENT)
    icon.save(OUT / "tapiz-lms-icon-512.png", optimize=True)


def create_feature_graphic() -> None:
    image = Image.new("RGB", (1024, 500), "#FFFFFF").convert("RGBA")

    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((620, -270, 1210, 320), fill=(91, 116, 232, 40))
    glow_draw.ellipse((-220, 280, 350, 700), fill=(91, 116, 232, 22))
    image = Image.alpha_composite(image, glow.filter(ImageFilter.GaussianBlur(95)))

    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((94, 126, 342, 374), radius=60, fill=TILE_BG, outline="#E7E2F0", width=2)
    draw_logo(draw, (218, 250), 3.6, INK, ACCENT)

    draw.text((404, 148), "Tapiz LMS", font=font(72, bold=True), fill="#171321")
    draw.text(
        (408, 249),
        "Predmeti, prisustvo i poeni\nna jednom mestu.",
        font=font(31),
        fill="#5A5566",
        spacing=10,
    )
    image.convert("RGB").save(OUT / "tapiz-lms-feature-1024x500.png", optimize=True)


if __name__ == "__main__":
    create_icon()
    create_feature_graphic()

