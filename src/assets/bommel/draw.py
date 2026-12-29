"""Draws the paper pompon: python3 draw.py

bommel.svg  the shape without colours, for Bommel.astro: a petal has the class t0 (shadow) to t9 (light)
icon.svg    the same in raspberry, for the browser tab
"""
import math
import random
from pathlib import Path

HERE = Path(__file__).parent
RASPBERRY = ("#86123a", "#cf2a5b", "#f58aa6")  # shadow, colour, light
# Rings of petals from the edge to the middle: radius, petals, height of a petal.
RINGS = ((1, 17, 0.5), (0.87, 16, 0.48), (0.72, 14, 0.44), (0.56, 11, 0.4), (0.4, 8, 0.36), (0.25, 6, 0.3), (0.13, 4, 0.22))


def mix(a, b, t):
    pairs = ((int(a[i : i + 2], 16), int(b[i : i + 2], 16)) for i in (1, 3, 5))
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in pairs)


def petals():
    """Lit from the upper left. Yields ring, outline, fold and tone of each petal, the outermost ring first."""
    random.seed(4)
    for ring, (radius, count, height) in enumerate(RINGS):
        for i in range(count):
            angle = (i + (ring % 2) / 2 + random.uniform(-0.16, 0.16)) / count * math.tau
            r, h = 400 * radius * random.uniform(0.95, 1.04), 400 * height
            w = 400 * math.pi * radius / count * 1.45 + 16
            lit = 0.5 + 0.5 * math.cos(angle - math.radians(-128))
            tone = 0.12 + 0.68 * lit * (0.45 + 0.55 * radius) + 0.2 * (1 - radius) + random.uniform(-0.1, 0.1)
            tip = random.uniform(-0.2, 0.2) * w

            def at(x, y):
                sin, cos = math.sin(angle), math.cos(angle)
                return f"{(r - y) * cos - x * sin:.0f} {(r - y) * sin + x * cos:.0f}"

            outline = (
                f"M{at(-w * 0.3, h)}C{at(-w * 1.05, h * 0.5)} {at(-w, h * 0.08)} {at(-w * 0.5, h * 0.02)}"
                f"Q{at(-w * 0.2, -h * 0.1)} {at(tip, h * 0.12)} {at(w * 0.3, h * 0.02)} {at(w * 0.6, -h * 0.08)}"
                f"C{at(w, h * 0.1)} {at(w * 1.05, h * 0.5)} {at(w * 0.3, h)}Z"
            )
            yield ring, outline, f"M{at(tip * 0.6, h * 0.75)}L{at(tip, h * 0.2)}", min(9, max(0, int(tone * 10)))


drawn = list(petals())
shape = "".join(f'<path class="t{tone}" d="{outline}"/><path d="{fold}"/>' for _, outline, fold, tone in drawn)
silhouette = "".join(outline for ring, outline, _, _ in drawn if ring == 0)
(HERE / "bommel.svg").write_text(
    '<svg xmlns="http://www.w3.org/2000/svg">'
    f'<symbol id="bommel" viewBox="-440 -440 880 880"><circle r="320" class="t0"/>{shape}</symbol>'
    f'<symbol id="bommel-shade" viewBox="-440 -440 880 880"><circle r="320"/><path d="{silhouette}"/></symbol></svg>\n'
)

dark, main, light = RASPBERRY
tones = [mix(dark, main, t / 4.5) if t < 4.5 else mix(main, light, (t - 4.5) / 4.5) for t in range(10)]
icon = "".join(f'<path d="{outline}" fill="{tones[tone]}"/>' for _, outline, _, tone in drawn)
(HERE / "icon.svg").write_text(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-440 -440 880 880"><circle r="320" fill="{dark}"/>{icon}</svg>\n'
)
