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


def draw_logo(draw: ImageDraw.ImageDraw, center: tuple[int, int], scale: float, color: str = "#FFFFFF") -> None:
    cx, cy = center
    bar_width = round(36 * scale)
    bar_height = round(10 * scale)
    stem_width = round(12 * scale)
    stem_height = round(39 * scale)
    radius = round(3 * scale)
    bar_left = cx - bar_width // 2
    bar_top = cy - round(20 * scale)
    draw.rounded_rectangle(
        (bar_left, bar_top, bar_left + bar_width, bar_top + bar_height),
        radius=radius,
        fill=color,
    )
    stem_left = cx - stem_width // 2
    draw.rounded_rectangle(
        (stem_left, bar_top, stem_left + stem_width, bar_top + stem_height),
        radius=radius,
        fill=color,
    )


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
    icon.convert("RGB").save(OUT / "tapiz-lms-icon-512.png", optimize=True)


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

    draw.text((404, 148), "Tapiz LMS", font=font(72, bold=True), fill="#FFFFFF")
    draw.text(
        (408, 249),
        "Predmeti, prisustvo i poeni\nna jednom mestu.",
        font=font(31),
        fill="#C9DCE2",
        spacing=10,
    )
    image.convert("RGB").save(OUT / "tapiz-lms-feature-1024x500.png", optimize=True)


if __name__ == "__main__":
    create_icon()
    create_feature_graphic()

