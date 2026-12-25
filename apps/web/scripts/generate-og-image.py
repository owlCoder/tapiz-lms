from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

OUT = Path(__file__).parent.parent / "public"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    family = "segoeuib.ttf" if bold else "segoeui.ttf"
    return ImageFont.truetype(f"C:/Windows/Fonts/{family}", size=size)


# Tapiz LMS "L" mark (web EcosystemLogoMark variant="lms", 48-unit grid,
# redrawn 2026-07-20): ink bar "M18,8 V34 H36" stroke-width 9 round-cap/join,
# accent diagonal flick "M30,14 L40,24" stroke-width 9 round-cap.
def draw_logo(draw: ImageDraw.ImageDraw, center: tuple[int, int], scale: float, bar_color: str, accent_color: str) -> None:
    cx, cy = center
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
    stroke([p(30, 14), p(40, 24)], accent_color)


TILE_BG = "#F6F4FA"
INK = "#221C30"
ACCENT = "#5B74E8"


def create_og_image() -> None:
    image = Image.new("RGB", (1200, 630), "#FFFFFF").convert("RGBA")

    # Warm orange/coral radial glow (top-right) + soft purple glow (bottom-left)
    # — same mesh-hero language as the landing page's DESIGN.md.
    glow = Image.new("RGBA", image.size, (0, 0, 0, 0))
    glow_draw = ImageDraw.Draw(glow)
    glow_draw.ellipse((760, -260, 1420, 340), fill=(252, 109, 38, 55))
    glow_draw.ellipse((-260, 340, 380, 900), fill=(119, 89, 194, 40))
    image = Image.alpha_composite(image, glow.filter(ImageFilter.GaussianBlur(120)))

    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((100, 165, 400, 465), radius=72, fill=TILE_BG, outline="#E7E2F0", width=3)
    draw_logo(draw, (250, 315), 4.3, INK, ACCENT)

    draw.text((460, 210), "Tapiz LMS", font=font(84, bold=True), fill="#171321")
    draw.text(
        (464, 320),
        "Predmeti, prisustvo i ocene\nna jednom mestu.",
        font=font(34),
        fill="#5A5566",
        spacing=14,
    )

    image.convert("RGB").save(OUT / "og-image.png", optimize=True)


if __name__ == "__main__":
    create_og_image()
