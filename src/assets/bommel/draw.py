"""Draws the three paper pompons as SVG files next to this script: python3 draw.py"""
import math
import random
from pathlib import Path

SKY = "#cfe6ea"
WOOL = ("#86123a", "#cf2a5b", "#f58aa6")  # shadow, colour, light
# Rings of petals from the edge to the middle: radius, petals, height of a petal.
RINGS = ((1, 17, 0.5), (0.87, 16, 0.48), (0.72, 14, 0.44), (0.56, 11, 0.4), (0.4, 8, 0.36), (0.25, 6, 0.3), (0.13, 4, 0.22))


def mix(a, b, t):
    pairs = ((int(a[i : i + 2], 16), int(b[i : i + 2], 16)) for i in (1, 3, 5))
    return "#" + "".join(f"{round(x + (y - x) * t):02x}" for x, y in pairs)


def pompon(seed, haze):
    """Lit from the upper left. The more haze, the further away it looks."""
    dark, main, light = (mix(c, SKY, haze) for c in WOOL)
    random.seed(seed)
    out = [f'<circle r="80" fill="{dark}"/>']
    for ring, (radius, count, height) in enumerate(RINGS):
        for i in range(count):
            angle = (i + (ring % 2) / 2 + random.uniform(-0.16, 0.16)) / count * math.tau
            r, h = 100 * radius * random.uniform(0.95, 1.04), 100 * height
            w = math.pi * r / count * 1.45 + 4
            lit = 0.5 + 0.5 * math.cos(angle - math.radians(-128))
            t = 0.16 + 0.62 * lit * (0.45 + 0.55 * radius) + 0.2 * (1 - radius) + random.uniform(-0.1, 0.1)
            colour = mix(dark, main, min(1, t * 2)) if t < 0.5 else mix(main, light, min(1, (t - 0.5) * 2))
            tip = random.uniform(-0.2, 0.2) * w

            def at(x, y):
                sin, cos = math.sin(angle), math.cos(angle)
                return f"{(r - y) * cos - x * sin:.1f} {(r - y) * sin + x * cos:.1f}"

            left = f"M{at(-w * 0.3, h)}C{at(-w * 1.05, h * 0.5)} {at(-w, h * 0.08)} {at(-w * 0.5, h * 0.02)}"
            top = f"Q{at(-w * 0.2, -h * 0.1)} {at(tip, h * 0.12)} {at(w * 0.3, h * 0.02)} {at(w * 0.6, -h * 0.08)}"
            right = f"C{at(w, h * 0.1)} {at(w * 1.05, h * 0.5)} {at(w * 0.3, h)}Z"
            out.append(f'<path d="{left}{top}{right}" fill="{colour}"/>')
            fold = f"M{at(tip * 0.6, h * 0.75)}L{at(tip, h * 0.2)}"
            out.append(f'<path d="{fold}" stroke="{mix(colour, dark, 0.55)}" stroke-width="1.2" stroke-linecap="round"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220">{"".join(out)}</svg>\n'


for name, seed, haze in (("front", 4, 0), ("left", 2, 0.28), ("right", 8, 0.4)):
    (Path(__file__).parent / f"{name}.svg").write_text(pompon(seed, haze))
