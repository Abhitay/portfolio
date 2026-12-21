"""Isometric drawing primitives (blocks on a plate, 2:1 dimetric projection) used by view_choice.py,
which draws the figure in the reading-mode popup. Every point goes through iso()."""
import os
from math import sqrt
INK, MUTED, SOFT = '#0a0a0a', '#5c5853', '#6f6b66'
SANS = "Inter, -apple-system, 'Segoe UI', sans-serif"
MONO = "'Geist Mono', ui-monospace, Menlo, monospace"
SERIF = "Fraunces, Georgia, serif"
O = [0.0, 0.0]  # origin, set per build


def iso(x, y, z=0):
    return O[0] + x - y, O[1] + (x + y) / 2 - z


def f(v):
    return f'{v:.2f}'.rstrip('0').rstrip('.')


STYLES = {
    'block': dict(top=None, left='rgba(10,10,10,0.07)', right='rgba(10,10,10,0.15)', rim='rgba(10,10,10,0.55)', lw=1.2),
    'input': dict(top='rgba(92,88,83,0.10)', left='rgba(92,88,83,0.16)', right='rgba(92,88,83,0.26)', rim='rgba(10,10,10,0.45)', lw=1),
    'store': dict(top='rgba(10,10,10,0.05)', left='rgba(10,10,10,0.10)', right='rgba(10,10,10,0.18)', rim='rgba(10,10,10,0.5)', lw=1.2),
    'focal': dict(top='rgba(10,10,10,0.86)', left='rgba(10,10,10,0.93)', right=INK, rim='rgba(255,255,255,0.35)', lw=1.2),
    'plate': dict(top='rgba(10,10,10,0.025)', left='rgba(10,10,10,0.06)', right='rgba(10,10,10,0.10)', rim='rgba(10,10,10,0.25)', lw=0.8),
    # quiet: line art for places where another element already owns the black (the homepage hero)
    'quiet': dict(top=None, left='rgba(10,10,10,0.035)', right='rgba(10,10,10,0.08)', rim='rgba(10,10,10,0.30)', lw=0.9, line='rgba(10,10,10,0.62)'),
    'quiet-focal': dict(top='rgba(10,10,10,0.07)', left='rgba(10,10,10,0.11)', right='rgba(10,10,10,0.18)', rim='rgba(10,10,10,0.45)', lw=1.1, line='rgba(10,10,10,0.85)'),
    'quiet-plate': dict(top=None, left='rgba(10,10,10,0.02)', right='rgba(10,10,10,0.04)', rim='rgba(10,10,10,0.14)', lw=0.7, line='rgba(10,10,10,0.22)'),
}


def prism(rect, z, t, style='block', sil_role=True):
    """Rounded prism. rect = (x0, y0, x1, y1, r) in model units, r > 0."""
    x0, y0, x1, y1, r = rect
    k, e, ry = r, r * sqrt(2), r / sqrt(2)
    zt, zb = z + t, z
    Bt, Rt, Ft, Lt = iso(x0+r, y0+r, zt), iso(x1-r, y0+r, zt), iso(x1-r, y1-r, zt), iso(x0+r, y1-r, zt)
    Rb, Fb, Lb = iso(x1-r, y0+r, zb), iso(x1-r, y1-r, zb), iso(x0+r, y1-r, zb)
    P = lambda p, dx=0, dy=0: f'{f(p[0]+dx)} {f(p[1]+dy)}'
    A = lambda s, p, dx=0, dy=0: f'A {f(e)} {f(ry)} 0 0 {s} {P(p, dx, dy)}'
    S = STYLES[style]
    sil = (f'M {P(Lt,-e)} {A(1,Lt,-k,-k/2)} L {P(Bt,-k,-k/2)} {A(1,Bt,k,-k/2)} L {P(Rt,k,-k/2)} {A(1,Rt,e)} '
           f'L {P(Rb,e)} {A(1,Rb,k,k/2)} L {P(Fb,k,k/2)} {A(1,Fb,-k,k/2)} L {P(Lb,-k,k/2)} {A(1,Lb,-e)} Z')
    top = (f'M {P(Ft,k,k/2)} {A(1,Ft,-k,k/2)} L {P(Lt,-k,k/2)} {A(1,Lt,-k,-k/2)} L {P(Bt,-k,-k/2)} '
           f'{A(1,Bt,k,-k/2)} L {P(Rt,k,-k/2)} {A(1,Rt,k,k/2)} Z')
    left = (f'M {P(Lt,-e)} {A(0,Lt,-k,k/2)} L {P(Ft,-k,k/2)} {A(0,Ft,0,ry)} L {P(Fb,0,ry)} '
            f'{A(1,Fb,-k,k/2)} L {P(Lb,-k,k/2)} {A(1,Lb,-e)} Z')
    right = (f'M {P(Ft,0,ry)} {A(0,Ft,k,k/2)} L {P(Rt,k,k/2)} {A(0,Rt,e)} L {P(Rb,e)} '
             f'{A(1,Rb,k,k/2)} L {P(Fb,k,k/2)} {A(1,Fb,0,ry)} Z')
    rim = f'M {P(Lt,-e)} {A(0,Lt,-k,k/2)} L {P(Ft,-k,k/2)} {A(0,Ft,k,k/2)} L {P(Rt,k,k/2)} {A(0,Rt,e)}'
    role = ' data-role="silhouette"' if sil_role else ''
    out = [f'<path{role} d="{sil}" fill="#ffffff"/>']
    if S['top']:
        out.append(f'<path d="{top}" fill="{S["top"]}"/>')
    out += [f'<path d="{left}" fill="{S["left"]}"/>', f'<path d="{right}" fill="{S["right"]}"/>',
            f'<path d="{rim}" fill="none" stroke="{S["rim"]}" stroke-width="0.8"/>',
            f'<path d="{sil}" fill="none" stroke="{S.get("line", INK)}" stroke-width="{S["lw"]}" stroke-linejoin="round"/>']
    return ''.join(out)


class Fig:
    def __init__(self, z_ground=8, tag_scale=1.0, show_tags=True, show_labels=True, rise=False, quiet=False):
        self.blocks, self.wires, self.zones, self.labels = [], [], [], []
        self.zg = z_ground  # plate top
        self.k = tag_scale          # tag type size multiplier (hero uses larger tags)
        self.show_tags, self.show_labels = show_tags, show_labels
        self.rise = rise            # blocks and tags get class iso-rise + a staggered --d delay
        self.quiet = quiet          # line-art skin: no black fills, plain-text labels

    def block(self, key, cx, cy, name, sub, h=30, w=88, d=88, kind='block', cyl=False, tech=None, step=None, r=None):
        r = r if r is not None else (w / 2 if cyl else 6)
        b = dict(key=key, cx=cx, cy=cy, w=w, d=d, h=h, r=r, kind=kind, name=name, sub=sub,
                 plain=(name, sub), tech=tech or (name, sub))
        if step is not None:
            b['step'] = step
        self.blocks.append(b)

    def use(self, view):
        """Switch every block's tag to its plain or technical label."""
        for b in self.blocks:
            b['name'], b['sub'] = b['tech'] if view == 'tech' else b['plain']
        return self

    def wire(self, pts, label=None, label_seg=0, dashed=False, label_side=-1):
        self.wires.append(dict(pts=pts, label=label, seg=label_seg, dashed=dashed, side=label_side))

    def zone(self, x0, y0, x1, y1, text):
        self.zones.append((x0, y0, x1, y1, text))

    def _render(self, title_slug):
        zg = self.zg
        self.ext = []  # (x0, y0, x1, y1) of every label and tag, for sizing
        self.labels = []
        xs = [b['cx'] - b['w']/2 for b in self.blocks] + [b['cx'] + b['w']/2 for b in self.blocks] + [x for w_ in self.wires for x, _ in w_['pts']]
        ys = [b['cy'] - b['d']/2 for b in self.blocks] + [b['cy'] + b['d']/2 for b in self.blocks] + [y for w_ in self.wires for _, y in w_['pts']]
        pad = 28
        X0, X1 = min(xs) - pad, max(xs) + pad
        Y0, Y1 = min(ys) - pad, max(ys) + pad
        for z in self.zones:
            X0, Y0, X1, Y1 = min(X0, z[0] - 24), min(Y0, z[1] - 24), max(X1, z[2] + 24), max(Y1, z[3] + 24)
        out = [prism((X0, Y0, X1, Y1, 14), 0, zg, 'quiet-plate' if self.quiet else 'plate', sil_role=False)]
        for x0, y0, x1, y1, text in self.zones:
            pts = ' '.join(f'{f(a)},{f(b)}' for a, b in (iso(x0, y0, zg), iso(x1, y0, zg), iso(x1, y1, zg), iso(x0, y1, zg)))
            out.append(f'<polygon points="{pts}" fill="rgba(10,10,10,0.03)" stroke="rgba(10,10,10,0.35)" stroke-width="0.8" stroke-dasharray="5,4"/>')
            if not self.show_labels:
                continue
            lx, ly = iso(x0, y0, zg)
            w = len(text) * 7.4 + 16
            self.ext.append((lx - w/2, ly - 26, lx + w/2, ly - 10))
            self.labels.append(f'<rect x="{f(lx - w/2)}" y="{f(ly - 26)}" width="{f(w)}" height="16" rx="2" fill="#ffffff"/>'
                               f'<text x="{f(lx)}" y="{f(ly - 14)}" fill="{MUTED}" font-size="10" font-weight="600" font-family="{SANS}" text-anchor="middle" letter-spacing="0.14em">{text}</text>')
        for wdef in self.wires:
            pts = [tuple(p) for p in wdef['pts']]
            # A ground point next to a back face (-x or -y side) is hidden by the block when it is
            # closer than the block's height (x = x0 - g + z, y = cy + z solves for z <= h).
            # So arrows arriving at a back face stop h + 8 short, where the head stays visible.
            (ax, ay), (bx, by) = pts[-2], pts[-1]
            for b in self.blocks:
                bx0, bx1, by0, by1 = b['cx'] - b['w']/2, b['cx'] + b['w']/2, b['cy'] - b['d']/2, b['cy'] + b['d']/2
                g = b['h'] + 8
                if bx > ax and abs(bx - bx0) < 1 and by0 <= by <= by1:
                    pts[-1] = (bx - g, by)
                elif by > ay and abs(by - by0) < 1 and bx0 <= bx <= bx1:
                    pts[-1] = (bx, by - g)
            sp = [iso(x, y, zg) for x, y in pts]
            d = 'M ' + ' L '.join(f'{f(a)} {f(b)}' for a, b in sp)
            da = ' stroke-dasharray="5,4"' if wdef['dashed'] else ''
            wc, ww = ('rgba(10,10,10,0.38)', 1) if self.quiet else (MUTED, 1.3)
            out.append(f'<path d="{d}" fill="none" stroke="{wc}" stroke-width="{ww}" stroke-linejoin="round"{da}/>')
            (ax, ay), (bx, by) = pts[-2], pts[-1]
            L = sqrt((bx-ax)**2 + (by-ay)**2); ux, uy = (bx-ax)/L, (by-ay)/L
            tip = (bx, by); base = (bx - ux*10, by - uy*10)
            head = [tip, (base[0] - uy*5, base[1] + ux*5), (base[0] + uy*5, base[1] - ux*5)]
            out.append('<polygon points="' + ' '.join(f'{f(a)},{f(b)}' for a, b in (iso(x, y, zg) for x, y in head)) + f'" fill="{wc}"/>')
            if wdef['label'] and self.show_labels:
                i = wdef['seg']; (a0, b0), (a1, b1) = sp[i], sp[i+1]
                mx, my = (a0 + a1) / 2, (b0 + b1) / 2
                t = wdef['label']; w = len(t) * 6.6 + 12
                y = my - 26 if wdef['side'] < 0 else my + 10
                self.ext.append((mx - w/2, y, mx + w/2, y + 16))
                self.labels.append(f'<rect x="{f(mx - w/2)}" y="{f(y)}" width="{f(w)}" height="16" rx="2" fill="#ffffff"/>'
                                   f'<text x="{f(mx)}" y="{f(y + 11.5)}" fill="{SOFT}" font-size="10.5" font-family="{MONO}" text-anchor="middle" letter-spacing="0.06em">{t}</text>')
        tags = []
        order = {id(b): i for i, b in enumerate(sorted(self.blocks, key=lambda b: (b.get('step', 0), -b['cy'])))}
        k = self.k
        for b in sorted(self.blocks, key=lambda b: b['cx'] + b['cy']):
            x0, y0 = b['cx'] - b['w']/2, b['cy'] - b['d']/2
            rect = (x0, y0, x0 + b['w'], y0 + b['d'], b['r'])
            anim = f' class="iso-rise" style="--d:{0.15 + 0.12 * b.get("step", order[id(b)]):.2f}s"' if self.rise else ''
            kind = ('quiet-focal' if b['kind'] == 'focal' else 'quiet') if self.quiet else b['kind']
            out.append(f'<g data-box data-name="{b["name"] or b["key"]}"{anim}>' + prism(rect, zg, b['h'], kind) + '</g>')
            if not (self.show_tags and b['name']):
                continue
            sx, sy = iso(b['cx'], b['cy'], zg + b['h'])
            focal = b['kind'] == 'focal'
            w = max(len(b['name']) * 8.4 * k, len(b['sub']) * 6.4 * k) + 22 * k
            w = 4 * round(w / 4)
            th, top = 44 * k, 26 * k
            self.ext.append((sx - w/2, sy - top, sx + w/2, sy - top + th))
            bg, fg, sc, st = (INK, '#ffffff', 'rgba(255,255,255,0.78)', INK) if focal else ('#ffffff', INK, MUTED, 'rgba(10,10,10,0.18)')
            if self.quiet:  # plain text on a white backing: no border, no black
                bg, fg, sc, st = ('#ffffff', INK, MUTED, 'none')
            tags.append(f'<g data-role="tag" data-name="{b["name"]}"{anim}><rect x="{f(sx - w/2)}" y="{f(sy - top)}" width="{w}" height="{f(th)}" rx="3" fill="{bg}" stroke="{st}" stroke-width="0.8"/>'
                        f'<text data-role="name" x="{f(sx)}" y="{f(sy - 7 * k)}" fill="{fg}" font-size="{f(15 * k)}" font-weight="600" font-family="{SANS}" text-anchor="middle">{b["name"]}</text>'
                        f'<text x="{f(sx)}" y="{f(sy + 10 * k)}" fill="{sc}" font-size="{f(12 * k)}" font-family="{SANS}" text-anchor="middle">{b["sub"]}</text></g>')
        return '\n'.join(out + self.labels + tags), (X0, Y0, X1, Y1)

    def build(self, slug, eyebrow, title, desc, margin=24, min_width=None):
        # pass 1: measure with origin 0, pass 2: place
        O[0] = O[1] = 0
        _, (X0, Y0, X1, Y1) = self._render(slug)
        corners = [iso(x, y, z) for x in (X0, X1) for y in (Y0, Y1) for z in (0, self.zg)]
        xs = [c[0] for c in corners] + [e[0] for e in self.ext] + [e[2] for e in self.ext]
        ys = [c[1] for c in corners] + [e[1] for e in self.ext] + [e[3] for e in self.ext]
        minx, maxx, miny, maxy = min(xs), max(xs), min(ys), max(ys) + self.zg
        O[0], O[1] = margin - minx, margin - miny
        body, _ = self._render(slug)
        W, H = round(maxx - minx + 2 * margin), round(maxy - miny + 2 * margin)
        svg = f'''<svg viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="{slug}-title {slug}-desc" style="min-width:{min(W, 760) if min_width is None else min_width}px">
  <title id="{slug}-title">{title}</title>
  <desc id="{slug}-desc">{desc}</desc>
  <rect width="100%" height="100%" fill="#ffffff"/>
  <g data-axo-plan data-origin="{f(O[0])} {f(O[1])}">
{body}
  </g>
</svg>'''
        html = f'''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{title}</title>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400&family=Inter:wght@400;500;600&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{ font-family: {SANS}; background: #ffffff; color: {INK}; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 3rem 2rem; }}
    .frame {{ max-width: 1100px; width: 100%; }}
    .diagram-container {{ width: 100%; overflow-x: auto; }}
    .eyebrow {{ font-size: 0.7rem; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: {MUTED}; margin-bottom: 0.5rem; }}
    h1 {{ font-family: {SERIF}; font-size: clamp(1.5rem, 2.4vw + 0.75rem, 2rem); font-weight: 500; letter-spacing: -0.02em; line-height: 1.15; margin-bottom: 1.5rem; }}
    svg {{ width: 100%; display: block; }}
    @media print {{ .diagram-container {{ overflow-x: visible; }} svg {{ min-width: 0 !important; }} }}
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">{eyebrow}</p>
    <h1>{title}</h1>
    <div class="diagram-container">
{svg}
    </div>
  </div>
</body>
</html>
'''
        open(os.path.join(os.path.dirname(os.path.abspath(__file__)), slug + '.html'), 'w').write(html)
        self.svg = svg
        return W, H



# ---- project figures (geometry only; built by __main__ and reused by home.py for thumbnails) ----
