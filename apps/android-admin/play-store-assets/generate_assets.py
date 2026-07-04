import math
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


# Tapiz Admin mark: hexagon "control boundary" + diamond "node" pulse + short
# stem (ic_launcher_foreground.xml, 64-grid: hexagon M32,10 L49.05,20 L49.05,40
# L32,50 L14.95,40 L14.95,20 Z; stem 29,14 6x10 r3; diamond centred (32,32)
# w/h 11.3). Bbox centre ~ (32, 30).
def draw_logo(draw: ImageDraw.ImageDraw, center: tuple[int, int], scale: float, color: str = "#FFFFFF") -> None:
    cx, cy = center
    origin_x = cx - round(32 * scale)
    origin_y = cy - round(30 * scale)

    def pt(x: float, y: float) -> tuple[float, float]:
        return (origin_x + x * scale, origin_y + y * scale)

    hexagon = [(32, 10), (49.05, 20), (49.05, 40), (32, 50), (14.95, 40), (14.95, 20)]
    stroke_width = max(round(5 * scale), 1)
    draw.line([pt(*p) for p in hexagon] + [pt(*hexagon[0])], fill=color, width=stroke_width, joint="curve")

    stem_left, stem_top = pt(29, 14)
    stem_right, stem_bottom = pt(35, 24)
    draw.rounded_rectangle((stem_left, stem_top, stem_right, stem_bottom), radius=round(3 * scale), fill=color)

    draw.polygon([pt(32, 24), pt(40, 32), pt(32, 40), pt(24, 32)], fill=color)


def create_icon() -> None:
    icon = gradient((512, 512), (30, 181, 212), (14, 112, 136))

    glow = Image.new("RGBA", icon.size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((-120, -140, 450, 430), fill=(255, 255, 255, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(95))
    icon = Image.alpha_composite(icon.convert("RGBA"), glow)

    shadow = Image.new("RGBA", icon.size, (0, 0, 0, 0))
    draw_logo(ImageDraw.Draw(shadow), (263, 269), 5.2, "#40063845")
    shadow = shadow.filter(ImageFilter.GaussianBlur(5))
    icon = Image.alpha_composite(icon, shadow)
    draw_logo(ImageDraw.Draw(icon), (256, 256), 5.2)
    icon.convert("RGB").save(OUT / "tapiz-admin-icon-512.png", optimize=True)


def create_feature_graphic() -> None:
    image = gradient((1024, 500), (8, 18, 24), (14, 62, 74)).convert("RGBA")

    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((620, -270, 1210, 320), fill=(30, 181, 212, 95))
    glow_draw.ellipse((-220, 280, 350, 700), fill=(30, 181, 212, 35))
    image = Image.alpha_composite(image, glow.filter(ImageFilter.GaussianBlur(95)))

    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((94, 126, 342, 374), radius=60, fill="#1598B5")
    draw_logo(draw, (218, 250), 3.2)

    draw.text((404, 148), "Tapiz Admin", font=font(72, bold=True), fill="#FFFFFF")
    draw.text(
        (408, 249),
        "Upravljanje ustanovama,\nlicencama i planovima.",
        font=font(31),
        fill="#C9DCE2",
        spacing=10,
    )
    image.convert("RGB").save(OUT / "tapiz-admin-feature-1024x500.png", optimize=True)


if __name__ == "__main__":
    create_icon()
    create_feature_graphic()
