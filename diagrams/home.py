"""Homepage visuals (diagram-design 2:1 dimetric, profile abhitay-portfolio).
- hero: drawn separately by diagrams/nyc/build.mjs (docs/figures/nyc-hero.svg)
- project thumbnails: 3D models from diagrams/blocks/build.mjs, injected as <img>
Injects SVGs into docs/index.html between <!-- NAME:START --> / <!-- NAME:END --> markers.
Run: python3 diagrams/home.py"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'docs', 'index.html')


def thumbs():
    # 3D models drawn by diagrams/blocks/build.mjs (docs/figures/proj-<slug>.svg); decorative, the link names the project
    return {slug: f'<img src="figures/proj-{slug}.svg" width="480" height="300" loading="lazy" alt="">'
            for slug in ('benefits-copilot', 'gated-agent', 'insights-engine')}


def inject(html, name, svg):
    pat = re.compile(rf'(<!-- {name}:START -->).*?(<!-- {name}:END -->)', re.S)
    assert pat.search(html), f'marker {name} missing in index.html'
    return pat.sub(lambda m: m.group(1) + '\n' + svg + '\n' + m.group(2), html)


if __name__ == '__main__':
    html = open(INDEX).read()
    for slug, svg in thumbs().items():
        html = inject(html, f'THUMB-{slug}', svg)
    open(INDEX, 'w').write(html)
    print('homepage visuals injected')
