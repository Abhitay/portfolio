"""Infographic for the "how would you like to read this?" popup.
diagram-design exploded axonometric (2:1 dimetric), profile abhitay-portfolio: two compact stacks,
white layers are in both views, black layers are technical-only. python3 diagrams/view_choice.py"""
import os
import iso3d
from iso3d import prism, iso, f, INK, MUTED, SANS, SERIF

W, H, STEP, T = 680, 252, 30, 7
FOOT = (0, 0, 80, 80, 6)
SLUG = 'view-choice'


def stack(ox, oy, layers, eyebrow):
    """layers bottom to top: (name, technical_only)."""
    iso3d.O[0], iso3d.O[1] = ox, oy
    out = [f'<text x="{ox}" y="22" fill="{MUTED}" font-size="10" font-weight="600" font-family="{SANS}" '
           f'text-anchor="middle" letter-spacing="0.16em">{eyebrow}</text>']
    for i, (name, tech) in enumerate(layers):
        z = i * STEP
        body = prism(FOOT, z, T, 'focal' if tech else 'block')
        rx = iso(80 - 6, 6, z)[0] + 6 * 2 ** 0.5      # right extreme of the slab
        ry = (iso(74, 6, z + T)[1] + iso(74, 6, z)[1]) / 2
        lx = ox + 98
        weight = '600' if tech else '500'
        out.append(f'<g data-part="{name}" data-name="{name}" data-z="{z}" data-t="{T}" data-level="{i}"'
                   f'{" data-focal" if tech else ""}>{body}'
                   f'<g data-role="label"><circle cx="{f(rx)}" cy="{f(ry)}" r="1.8" fill="{INK}"/>'
                   f'<line data-role="leader" x1="{f(rx + 5)}" y1="{f(ry)}" x2="{lx - 8}" y2="{f(ry)}" stroke="rgba(10,10,10,0.40)" stroke-width="0.8"/>'
                   f'<text data-role="name" x="{lx}" y="{f(ry + 4)}" fill="{INK}" font-size="12.5" font-weight="{weight}" font-family="{SANS}">{name}</text></g></g>')
    return '\n'.join(out)


def build():
    oy = H - 16 - 78  # bottom slab's front corner sits 16px above the frame
    plain = stack(118, oy, [('Results', False), ('How it works', False), ('The idea', False)], 'PLAIN VIEW')
    tech = stack(438, oy, [('Results, exact metrics', False), ('Evaluation protocol', True), ('Methods and parameters', True),
                           ('Architecture', False), ('Problem framing', False)], 'TECHNICAL VIEW')
    svg = f'''<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="{SLUG}-title {SLUG}-desc">
  <title id="{SLUG}-title">Plain view and technical view</title>
  <desc id="{SLUG}-desc">Two stacks of page layers: the plain view has the idea, how it works and the results; the technical view rewrites them as problem framing, architecture and results with exact metrics, and adds methods and parameters and the evaluation protocol, shown in black.</desc>
  <rect width="100%" height="100%" fill="#ffffff"/>
  <g data-exploded data-origin="118 {oy}" data-gap="{STEP}">
{plain}
{tech}
  </g>
</svg>'''
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Plain view and technical view</title>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{ font-family: {SANS}; background: #fff; color: {INK}; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 3rem 2rem; }}
    .frame {{ max-width: 760px; width: 100%; }}
    .diagram-container {{ width: 100%; overflow-x: auto; }}
    .eyebrow {{ font-size: 0.7rem; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: {MUTED}; margin-bottom: 0.5rem; }}
    h1 {{ font-family: {SERIF}; font-size: 1.75rem; font-weight: 500; letter-spacing: -0.02em; margin-bottom: 1.5rem; }}
    svg {{ width: 100%; display: block; }}
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Exploded axonometric · Reading modes</p>
    <h1>Same project, written two ways</h1>
    <div class="diagram-container">
{svg}
    </div>
  </div>
</body>
</html>
'''
    open(os.path.join(os.path.dirname(os.path.abspath(__file__)), SLUG + '.html'), 'w').write(html)


if __name__ == '__main__':
    build()
    print('ok')
