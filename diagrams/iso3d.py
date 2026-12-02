"""3D flow diagrams: blocks standing on a plate, connectors drawn flat on the ground.
diagram-design 2:1 dimetric projection (type-exploded / type-axonometric-plan), profile abhitay-portfolio.
Every point goes through iso(). python3 diagrams/iso3d.py"""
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
def p1(**kw):
    F = Fig(**kw)
    F.block('q', 0, 0, 'Member question', '“What’s my ER copay?”', h=16, kind='input', tech=('User query', 'free text, one turn'))
    F.block('router', 190, 0, 'Question sorter', 'code, coverage or unclear?', h=40, kind='focal', tech=('Intent router', 'LLM → Route schema + guards'))
    F.block('ask', 0, -210, 'Ask or decline', '“Which plan?” or off-topic', h=24, tech=('Clarify / refuse', 'ambiguous · out_of_scope'))
    F.block('code', 210, -210, 'Code lookup', 'exact match, never fuzzy', h=30, tech=('Exact code lookup', 'HCPCS II · CARC · RARC'))
    F.block('cache', 390, 0, 'Saved answers', 'reused for the same plan only', h=36, kind='store', cyl=True, tech=('Semantic cache', 'key = (intent, plan)'))
    F.block('search', 580, 0, 'Plan search', 'by keyword and by meaning', h=32, tech=('Hybrid retrieval', 'BM25 + dense → RRF → rerank'))
    F.block('answer', 770, 0, 'Sourced answer', 'every sentence checked', h=18, kind='input', tech=('Grounded answer', 'cite per sentence + judge'))
    F.wire([(44, 0), (146, 0)])
    F.wire([(210, -44), (210, -166)], 'CODE', label_side=1)
    F.wire([(170, -44), (170, -120), (0, -120), (0, -166)], 'UNCLEAR', label_seg=1)
    F.wire([(234, 0), (346, 0)], 'COVERAGE')
    F.wire([(434, 0), (536, 0)], 'MISS')
    F.wire([(624, 0), (726, 0)])
    F.wire([(390, 44), (390, 110), (770, 110), (770, 44)], 'HIT', label_seg=1, label_side=1)
    return F


def p2(**kw):
    F = Fig(**kw)
    F.zone(296, 112, 724, 232, 'ENFORCED IN CODE')
    F.block('cust', 0, 0, 'Customer', '“Refund this $35 fee”', h=16, kind='input', tech=('Simulated customer', 'LLM with a private goal'))
    F.block('agent', 170, 0, 'AI agent', 'picks the next step', h=32, tech=('Tool-calling loop', 'typed NextAction per step'))
    F.block('read', 340, 0, 'Look-up tools', 'account, transactions, policy', h=26, tech=('Read tools (MCP)', 'customer · txns · policy'))
    F.block('money', 340, 172, 'Money tools', 'refund or dispute', h=26, tech=('Write tools (MCP)', 'issue_refund · file_dispute'))
    F.block('caps', 510, 172, 'Policy limits', '$250 cap, time windows', h=26, tech=('Policy caps', 'propose + execute time'))
    F.block('gate', 680, 172, 'Approval step', 'waits for a person', h=40, kind='focal', tech=('Approval gate', 'checkpoint, bound to args'))
    F.block('db', 680, -60, 'Bank records', 'test bank, made-up data', h=36, kind='store', cyl=True, tech=('SQLite bank', 'end state is audited'))
    F.block('human', 920, 172, 'Human reviewer', 'approves the exact request', h=18, kind='input', tech=('Reviewer policy', 'oracle · rubber-stamp · noisy'))
    F.wire([(44, 0), (126, 0)])
    F.wire([(214, 0), (296, 0)], 'LOOK UP')
    F.wire([(384, -24), (636, -24)], 'READ')
    F.wire([(170, 44), (170, 172), (296, 172)], 'MOVE MONEY', label_seg=1, label_side=1)
    F.wire([(384, 172), (466, 172)])
    F.wire([(554, 172), (636, 172)])
    F.wire([(724, 160), (876, 160)], 'ASK')
    F.wire([(876, 184), (724, 184)], dashed=True, label='DECIDES', label_side=1)
    F.wire([(680, 128), (680, -16)], 'ON APPROVAL', label_side=1)
    return F


def p3(**kw):
    F = Fig(**kw)
    F.block('data', 0, 0, 'Drug reviews', '5,000 rows, text + ratings', h=34, kind='store', cyl=True, tech=('UCI Drug Review', '5k sample · y = rating ≤ 4'))
    F.block('trend', 190, -280, 'Topic trends', 'what people mention more', h=24, tech=('Topic trends', 'k-means (12) + z-test'))
    F.block('extract', 190, -140, 'AI reads reviews', 'side effects, severity, tone', h=28, tech=('LLM extraction', 'schema-validated, κ-checked'))
    F.block('classic', 190, 0, 'Standard features', 'word counts, meaning', h=28, tech=('Baseline features', 'TF-IDF · embeddings'))
    F.block('ideas', 190, 140, 'AI-suggested features', 'kept only if they help', h=28, tech=('LLM-proposed features', 'sandboxed, kept on CV lift'))
    F.block('ladder', 420, 0, 'Step-by-step test', 'what each addition adds', h=42, kind='focal', tech=('XGBoost ladder', 'paired bootstrap ΔAUC'))
    F.block('report', 640, 0, 'Insights report', 'only calculated numbers', h=18, kind='input', tech=('Templated report', 'numbers injected'))
    F.wire([(44, 0), (146, 0)])
    F.wire([(14, -44), (14, -140), (146, -140)], '250 AI CALLS', label_seg=1)
    F.wire([(-14, -44), (-14, -280), (146, -280)])
    F.wire([(0, 44), (0, 140), (146, 140)])
    F.wire([(234, 0), (376, 0)])
    F.wire([(234, -140), (420, -140), (420, -44)])
    F.wire([(234, 140), (420, 140), (420, 44)])
    F.wire([(464, 0), (596, 0)], 'SCORES')
    F.wire([(234, -280), (640, -280), (640, -44)], 'TRENDS', label_seg=0)
    return F


if __name__ == '__main__':
    def both(F, slug, eyebrow, title, desc, tdesc):
        print(slug, F.use('plain').build(slug, eyebrow, title, desc),
              F.use('tech').build(slug + '-tech', eyebrow + ' · technical', title, tdesc))

    both(p1(), 'benefits-copilot-flow3d', '3D flow · Benefits copilot', 'How one question moves through the copilot',
         'Three-dimensional flow: a member question reaches the question sorter, which sends codes to an exact lookup, unclear or off-topic questions to a clarifying reply or refusal, and coverage questions to saved answers for that plan, then plan search, then a sourced answer.',
         'Three-dimensional architecture: an LLM intent router with guards dispatches to exact HCPCS, CARC and RARC lookup, to clarify or refuse, or to a plan-scoped semantic cache backed by hybrid BM25 and dense retrieval with RRF and reranking, ending in a grounded answer with per-sentence citations checked by a judge.')
    both(p2(), 'gated-agent-flow3d', '3D flow · Gated support agent', 'Where the approval boundary sits',
         'Three-dimensional flow: a customer message reaches the AI agent, which can use look-up tools freely, but refund and dispute requests pass through policy limits enforced in code and an approval step, and only reach the bank records after a person approves.',
         'Three-dimensional architecture: a typed tool-calling loop calls read tools over MCP freely, while write tools pass server-side policy caps and an approval gate bound to the run and exact arguments before the SQLite bank changes; reviewer policy varies between oracle, rubber-stamp and noisy in evaluation.')
    both(p3(), 'insights-engine-flow3d', '3D flow · LLM insights engine', 'Which LLM contributions earn their cost',
         'Three-dimensional flow: drug reviews feed standard text features, details the AI pulls out, features the AI suggests and topic trends; a step-by-step test scores each addition and the insights report quotes only calculated numbers.',
         'Three-dimensional architecture: a 5,000-row UCI Drug Review sample feeds TF-IDF and embedding baselines, schema-validated LLM extraction, sandboxed LLM-proposed features and k-means topic trends; an XGBoost feature ladder measures paired bootstrap AUC lift per rung and a templated report injects computed numbers.')
