"""Builds the three case-study pages. The How-it-works figure is docs/figures/case-<slug>.svg (node diagrams/blocks/build.mjs);
the view popup infographic is still inlined from diagrams/view-choice.html.
Edit the copy here and run: python3 diagrams/pages.py"""
import os, re, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')

def svg_of(slug):
    s = open(os.path.join(ROOT, 'diagrams', slug + '.html')).read()
    return s[s.index('<svg'):s.index('</svg>') + 6]

HEAD = '''<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <meta name="description" content="{desc}" />
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-6V9RNG3QS4"></script>
  <script src="scripts/ga.js"></script>
  <script src="scripts/main.js" defer></script>
  <title>{title} | Case Study</title>
  <link rel="icon" type="image/svg+xml" href="favicon/favicon.svg">
  <link rel="apple-touch-icon" href="favicon/apple-touch-icon.png">
  <link rel="shortcut icon" href="favicon/favicon.ico">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles/main.css">

  <link rel="canonical" href="https://abhitay.me/{slug}.html" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta name="author" content="Abhitay Shinde" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Abhitay Shinde" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:url" content="https://abhitay.me/{slug}.html" />
  <meta property="og:title" content="{title} | Case Study" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:image" content="https://abhitay.me/og-image.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Abhitay Shinde, Data Scientist" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title} | Case Study" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="https://abhitay.me/og-image.png" />
  <script type="application/ld+json">
{ld}
  </script>
</head>
<body>

  <nav>
    <div class="left"><a href="index.html">Abhitay Shinde</a></div>
    <div class="right">
      <button class="nav-toggle" aria-expanded="false" aria-label="Toggle navigation">☰</button>
      <div class="nav-links">
        <a href="index.html#projects">Projects</a>
        <a href="index.html#experience">Experience</a>
        <a href="index.html#publications">Publications</a>
        <a href="index.html#education">Education</a>
        <a href="index.html#contact">Contact</a>
      </div>
    </div>
  </nav>

  <section>
    <div class="breadcrumb">
      <a href="index.html">Home</a>
      <span class="crumb-sep">/</span>
      <a href="index.html#projects">Case Studies</a>
      <span class="crumb-sep">/</span>
      <span>{crumb}</span>
    </div>
  </section>

  <section class="hero">
    <h1>{h1}</h1>
    <p class="subtitle">{subtitle}</p>
    <div class="tech-tags">
{tags}
    </div>
    <p class="research-meta case-repo"><a href="https://github.com/Abhitay/{repo}" target="_blank">Code on GitHub</a></p>
  </section>
'''

VIEW_UI = '''
  <div class="view-toggle" role="group" aria-label="Reading mode">
    <span class="view-toggle-label">Reading</span>
    <button type="button" data-view-btn="plain" aria-pressed="false">Plain</button>
    <button type="button" data-view-btn="tech" aria-pressed="true">Technical</button>
  </div>

  <dialog id="view-dialog" class="view-dialog" aria-labelledby="view-dialog-title">
    <p class="view-dialog-eyebrow">Before you start</p>
    <h2 id="view-dialog-title">How would you like to read this?</h2>
    <p class="view-dialog-lead">The same project, written two ways. Switch any time with the toggle in the corner.</p>
    <div class="view-dialog-figure">
''' + '{{VIEW_FIG}}' + '''
    </div>
    <div class="view-dialog-choices">
      <button type="button" class="view-choice" data-view-choice="plain">
        <strong>Plain view</strong>
        <span>The idea, how it works and the results, in everyday language, around one real example.</span>
        <em>For recruiters and hiring teams</em>
      </button>
      <button type="button" class="view-choice" data-view-choice="tech">
        <strong>Technical view</strong>
        <span>Rewritten for practitioners: failure modes, methods and parameters, the evaluation protocol and threats to validity.</span>
        <em>For data scientists and engineers</em>
      </button>
    </div>
  </dialog>
'''


def figure(slug, caption):
    return (f'<div class="fig fig-3d">\n      <div class="fig-svg">\n{svg_of(slug)}\n      </div>\n'
            f'      <p class="caption">{caption}</p>\n    </div>')


def dual(text):
    """'plain||technical' renders both, one per view."""
    if '||' not in text:
        return text
    a, b = text.split('||', 1)
    return f'<span class="only-plain">{a}</span><span class="only-tech">{b}</span>'


def results_table(rows, head=('What is measured||Metric', 'Compared against||Baseline', 'n', 'Result [95% range]||Result [95% CI]')):
    th = ''.join(f'<th>{dual(h)}</th>' for h in head)
    def cell(r):  # a 4th element is the measured result; rows without one are still pending
        return f'<td>{dual(r[3])}</td>' if len(r) > 3 else '<td class="pending">Pending run</td>'
    tr = '\n'.join(f'        <tr><td>{dual(r[0])}</td><td>{dual(r[1])}</td><td>{r[2]}</td>{cell(r)}</tr>' for r in rows)
    return f'''    <div class="table-scroll">
    <table class="results-table">
      <thead><tr>{th}</tr></thead>
      <tbody>
{tr}
      </tbody>
    </table>
    </div>'''


def toc(items):
    lis = []
    for anchor, text, subs in items:
        sub = ''
        if subs:
            sub = '\n        <ul>\n' + '\n'.join(f'          <li><a href="#{a}">{t}</a></li>' for a, t in subs) + '\n        </ul>\n      '
        lis.append(f'      <li><a href="#{anchor}">{text}</a>{sub}</li>')
    return '''  <section id="contents" class="toc" aria-label="Contents">
    <h2>Contents</h2>
    <ol>
''' + '\n'.join(lis) + '''
    </ol>
  </section>
'''


def build(p):
    ld = json.dumps({"@context": "https://schema.org", "@type": "TechArticle", "headline": p['h1'], "description": p['desc'],
                     "url": f"https://abhitay.me/{p['slug']}.html", "image": "https://abhitay.me/og-image.png", "inLanguage": "en",
                     "author": {"@type": "Person", "name": "Abhitay Shinde", "url": "https://abhitay.me/"},
                     "publisher": {"@type": "Person", "name": "Abhitay Shinde", "url": "https://abhitay.me/"},
                     "mainEntityOfPage": {"@type": "WebPage", "@id": f"https://abhitay.me/{p['slug']}.html"}}, indent=2)
    tags = '\n'.join(f'      <span class="tag">{t}</span>' for t in p['tags'])
    html = HEAD.format(desc=p['desc'], title=p['title'], slug=p['slug'], ld=ld, crumb=p['crumb'], h1=p['h1'],
                       subtitle=p['subtitle'], tags=tags, repo=p['repo'])
    body = re.sub(r'\[\[(.+?)\]\]', r'<span class="only-tech">\1</span>', page_body(p), flags=re.S)
    html += body + VIEW_UI.replace('{{VIEW_FIG}}', svg_of('view-choice')) + '\n  <footer>© 2026 Abhitay Shinde</footer>\n  <script src="scripts/view-toggle.js" defer></script>\n\n</body>\n</html>\n'
    html = html.replace('<body>', '<body class="view-tech">', 1)
    assert '—' not in html, p['slug']
    open(os.path.join(DOCS, p['slug'] + '.html'), 'w').write(html)


STD_TOC = lambda how: toc([('idea', 'The Idea', []), ('how', 'How It Works', how),
                          ('measured', 'How It Is Measured', []), ('results', 'Results', [])])

# =====================================================================
# Two versions of every page. Plain: a recruiter can follow it. Technical: written for a data
# science manager (methods, parameters, trade-offs, protocol). Both are in the markup; the
# reading-mode toggle (scripts/view-toggle.js) shows one. Markup defaults to technical for crawlers.
# =====================================================================

def B(plain, tech):
    """A block with a plain and a technical version."""
    return f'<div class="only-plain">{plain}</div>\n    <div class="only-tech">{tech}</div>'


def H(plain, tech):
    """Inline text (headings, links) with a plain and a technical version."""
    return f'<span class="only-plain">{plain}</span><span class="only-tech">{tech}</span>'


def fig3d(slug, cap_plain, cap_tech, key):
    """A 3D scene from diagrams/blocks/build.mjs with numbered markers, and a key that links each number to its step."""
    items = '\n'.join(f'        <li><a href="#{sid}"><span class="fig-key-n">{i}</span>{H(a, b)}</a></li>' for i, (sid, a, b) in enumerate(key, 1))
    alt = re.sub(r'<[^>]+>', '', cap_plain).replace('"', '&quot;')
    return (f'<div class="fig fig-3d">\n      <div class="fig-svg"><img src="figures/{slug}.svg" width="960" height="540" loading="lazy" alt="{alt}"></div>\n'
            f'      <ol class="fig-key">\n{items}\n      </ol>\n      <p class="caption">{H(cap_plain, cap_tech)}</p>\n    </div>')


def fig2(slug, cap_plain, cap_tech):
    return (f'<div class="fig fig-3d">\n      <div class="fig-svg">\n'
            f'<div class="only-plain">{svg_of(slug)}</div>\n<div class="only-tech">{svg_of(slug + "-tech")}</div>\n'
            f'      </div>\n      <p class="caption">{H(cap_plain, cap_tech)}</p>\n    </div>')


SECTIONS = {'idea': ('The Idea', 'Problem Framing'), 'how': ('How It Works', 'Architecture and Methods'),
            'measured': ('How It Is Measured', 'Evaluation Protocol'), 'results': ('Results', 'Results')}


def page_body(p):
    steps = p['steps']
    toc_items = []
    for key in ('idea', 'how', 'measured', 'results'):
        a, b = SECTIONS[key]
        sub = ''
        if key == 'how':
            sub = '\n        <ul>\n' + '\n'.join(f'          <li><a href="#{s[0]}">{H(s[1], s[2])}</a></li>' for s in steps) + '\n        </ul>\n      '
        toc_items.append(f'      <li><a href="#{key}">{H(a, b)}</a>{sub}</li>')
    out = [f'''
  <section id="tldr" class="tldr">
    <h2>TL;DR</h2>
    {B(p['tldr'][0], p['tldr'][1])}
  </section>

  <section id="contents" class="toc" aria-label="Contents">
    <h2>Contents</h2>
    <ol>
''' + '\n'.join(toc_items) + f'''
    </ol>
  </section>

  <section id="idea">
    <h2>{H(*SECTIONS['idea'])}</h2>
    {B(p['idea'][0], p['idea'][1])}
  </section>

  <section id="how">
    <h2>{H(*SECTIONS['how'])}</h2>
    {B(p['how_intro'][0], p['how_intro'][1])}
    {fig3d(p['fig'], p['cap'][0], p['cap'][1], p['key'])}
''']
    for i, (sid, hp, ht, bp, bt) in enumerate(steps, 1):
        out.append(f'''
    <h3 id="{sid}">{i} · {H(hp, ht)}</h3>
    {B(bp, bt)}''')
        if p.get('finding') and p['finding'][0] == sid:
            out.append(f'''
    <div class="findings">
      <strong>{H(p['finding'][1], p['finding'][2])}</strong>
      {B(p['finding'][3], p['finding'][4])}
    </div>''')
    out.append(f'''
  </section>

  <section id="measured">
    <h2>{H(*SECTIONS['measured'])}</h2>
    {B(p['measured'][0], p['measured'][1])}
  </section>

  <section id="results">
    <h2>Results</h2>
{p['table']}
    <div class="findings warning">
      <strong>{H('Known limits', 'Threats to validity')}</strong>
      {B(p['limits'][0], p['limits'][1])}
    </div>
  </section>
''')
    return ''.join(out)


# =====================================================================
# P1 · Benefits RAG copilot
# =====================================================================
P1 = dict(slug='benefits-rag-copilot', repo='plan-benefits-copilot', title='Benefits RAG Copilot', crumb='Benefits RAG Copilot',
  h1='A Benefits Copilot That Knows When Not to Answer',
  subtitle=H('An AI assistant that answers health-plan questions from the official documents, quotes its source for every sentence, and asks instead of guessing.',
             'Routed RAG over public CMS plan documents: exact code lookup, plan-scoped hybrid retrieval, per-sentence grounding and a scoped semantic cache, evaluated on held-out and adversarial questions.'),
  desc='Case study: an AI assistant for health-plan questions that sorts each question first, looks up billing codes exactly, searches only the member\'s plan, checks every sentence against its source, and reuses answers only within the same plan.',
  tags=['RAG', 'Hybrid Search', 'Reranking', 'Query Routing', 'Semantic Cache', 'LLM-as-Judge', 'Evaluation'],
  fig='case-benefits-copilot',
  key=[('step-route', 'The desk sorts each question', 'Router: intent classification'),
       ('step-code', 'The card catalog: codes, exact or nothing', 'Exact-match code index'),
       ('step-search', "The stacks: one section per plan", 'Plan-scoped hybrid retrieval'),
       ('step-check', 'The tables: every sentence checked', 'Per-sentence grounding judge'),
       ('step-cache', 'The cubbies: answers kept per plan', 'Plan-scoped semantic cache')],
  tldr=('''<p>People ask health-plan questions in very different shapes, and an AI assistant that treats them all the same gets the risky ones wrong. This one <strong>works out what kind of question it is before answering</strong>. Billing codes get an exact lookup. Coverage questions are answered only from the member's own plan, with a quoted source behind every sentence. A question that doesn't say which plan gets a follow-up question instead of a guess. It is built on public Medicare documents and three real plan summaries.</p>
    <p><strong>Results:</strong> sorting the question first is what makes it work: it handled all 37 test questions correctly, against 57% when every question went straight to document search (+43 points, range +27 to +59). Smarter search barely beat plain keyword search on these documents, and an answer cache matched on wording alone could not tell a reworded question from a different one, so it was switched off rather than risk wrong answers. The AI calls were answered by Claude through Claude Code, not a paid API.</p>''',
'''<p>A RAG system over public CMS documents (Medicare &amp; You 2027 plus three Summary of Benefits and Coverage PDFs, 580 chunks) with an <strong>LLM intent router in front of retrieval</strong>. Codes (HCPCS Level II, CARC, RARC) resolve by exact match. Plan-ambiguous and out-of-scope queries are clarified or refused. Coverage queries pass a plan-scoped semantic cache, then hybrid retrieval (BM25 + dense, reciprocal rank fusion, rerank), then generation with a citation on every sentence and an LLM groundedness filter.</p>
    <p>Evaluation is held-out (21 dev / 37 test, all tuning on dev), baseline-relative (BM25-only, no router, unscoped cache), with paired bootstrap and Wilson 95% CIs and a 13-item adversarial slice. <strong>Results:</strong> routing adds +0.43 handled-correctly [0.27, 0.59] over no router; hybrid + rerank vs BM25 is Δ nDCG@10 +0.02 [−0.01, 0.06]; no cache threshold separated paraphrases from same-plan near-misses on dev, so the cache tuned itself off. LLM calls were served by Claude Haiku/Sonnet via Claude Code agents (record-and-replay); embeddings and reranking are bge-small and MiniLM cross-encoder, run locally.</p>
    <p><strong>Stack:</strong> Python, rank-bm25, NumPy cosine search, Pydantic structured outputs, pypdf. One provider-agnostic <code>llm.py</code> (<code>complete</code>, <code>embed</code>, <code>rerank</code>); no model weights are changed.</p>'''),
  idea=('''<p>
      Picture a call-center agent with a member on the line: <em>"My statement says CO-45 and I owe $180. Also, what's my
      ER copay?"</em> That is two different questions in one breath. The first is a lookup: CO-45 is an official billing
      code with exactly one meaning. The second depends entirely on which plan the member has, and the answer sits in a
      table on page four of a PDF.
    </p>
    <p>
      A general chatbot answers both the same way, and that is where it goes wrong. It answers a code with something that
      merely looks similar. It quotes one plan's copay for a different plan. When the member never says which plan they
      are on, it quietly picks one. Each mistake sounds confident, which is what makes it costly.
    </p>
    <p>
      So the idea is simple: <strong>work out what kind of question it is first</strong>, then handle each kind the way it
      needs. Codes get an exact answer or a clear "not found". Coverage questions only look at the member's own plan.
      Anything unclear gets a question back.
    </p>''',
'''<p>
      A single-path RAG pipeline (embed, retrieve top-k, generate) fails on benefits questions in four predictable ways,
      and none of them is fixed by a better generator:
    </p>
    <ul>
      <li><strong>Identifier collapse.</strong> Alphanumeric codes such as <code>CO-45</code> or <code>J1885</code> embed poorly. Nearest-neighbour search returns a similar-looking code, and the model describes it confidently.</li>
      <li><strong>Cross-plan contamination.</strong> Benefit summaries share a federal template, so the "Emergency room care" chunk of every plan is a near-duplicate. Unscoped retrieval mixes plans, and the copay quoted belongs to someone else's plan.</li>
      <li><strong>Unresolved slots.</strong> When the query never names the plan, the model imputes one instead of asking.</li>
      <li><strong>Ungrounded numerics.</strong> Dollar amounts and percentages are the easiest tokens to hallucinate and the costliest to get wrong.</li>
    </ul>
    <p>
      The design maps one component to each failure mode. Most of the risk lives in <strong>routing and scoping</strong>,
      before generation, so that is where the system spends its complexity.
    </p>'''),
  how_intro=('<p>Picture the copilot as a small library with its roof off. Each number marks one step of an answer, in the order the sections below follow.</p>',
             '<p>Each numbered component maps to one subsection below. The router is the only decision point; every downstream path handles exactly one intent, and the cache and retriever never see a query without a resolved plan.</p>'),
  cap=("A question comes in at the desk and goes to exactly one place: the card catalog for billing codes, the member's own section of the stacks for coverage, or back to the member if the plan is unclear. Answers are checked at the tables and kept, per plan, in the cubbies.",
       'Router (desk) dispatches to exact lookup (catalog), plan-scoped hybrid retrieval (one section of the stacks per plan), per-sentence grounding (tables) and a plan-scoped semantic cache (cubbies). The clarify path returns to the user without retrieval.'),
  steps=[
    ('step-route', 'Sort the question first', 'Intent routing with guarded structured output',
     '''<p>
      One AI call reads the question and fills in a fixed form: what kind of question it is (code, coverage, unclear or
      off-topic), which plan it mentions, and any codes in it. Simple rules then double-check that form. A code only counts
      if it actually appears in the question, and a coverage question with no plan is marked unclear. The AI can still
      misread a question, but these checks stop it from making the costly mistake: guessing.
    </p>''',
     '''<p>
      One structured-output call returns <code>Route{intent, plan, codes[]}</code> validated against a Pydantic schema, with
      <code>intent ∈ {code_lookup, benefit_question, ambiguous, out_of_scope}</code>. Deterministic post-guards then
      constrain it: a code is kept only if it is a literal substring of the query (blocks hallucinated codes), a
      <code>benefit_question</code> without a plan is demoted to <code>ambiguous</code>, and a <code>code_lookup</code>
      without a code is demoted too.
    </p>
    <p>
      The guards make router errors <strong>asymmetric by design</strong>: when the router is wrong, the system errs
      toward asking, which costs one conversational turn, rather than toward guessing, which costs a wrong answer. The
      router's value is measured directly against a no-router baseline that sends every query to RAG.
    </p>'''),
    ('step-code', 'Codes: exact or nothing', 'Exact lookup for identifiers',
     '''<p>
      "CO-45" goes to a lookup table built from the official code lists: 8,770 procedure codes and about 1,600 claim
      adjustment codes. Nothing here is approximate. A code that doesn't exist comes back as "not found", never as the
      closest match.
    </p>''',
     '''<p>
      Codes resolve through a dictionary over 8,770 HCPCS Level II codes, 408 CARC and 1,225 RARC entries, with light
      normalisation (case, hyphenation) and <strong>no fuzzy or embedding match</strong>. Terminated and deactivated codes
      are kept and flagged rather than dropped, since members still receive statements that use them. A code that is not
      in the lists returns an explicit not-found, which the gold set tests with a fabricated code.
    </p>
    <p>
      This path carries no retrieval error by construction, so it is reported as a design property. The measurable risk
      moves upstream to whether the router extracts the code correctly, which the hard slice probes with partial and
      misspelled codes (<code>A002</code>, <code>N-130</code>, <code>j1941</code>).
    </p>'''),
    ('step-search', 'Coverage: search one plan', 'Plan-scoped hybrid retrieval',
     '''<p>
      "What's my ER copay on the NYSHIP HMO?" only searches that plan's documents, and it searches them two ways at once.
      Keyword search catches exact phrases like "out-of-pocket limit". Meaning-based search catches the same idea in other
      words, like "the most I'd ever pay". The two result lists are combined, and a second model re-orders the top few by
      relevance. Documents are split along their own structure: plan summaries follow a standard government template, so
      each piece is one section of that template.
    </p>''',
     '''<p>
      <strong>Chunking</strong> is structure-aware. SBCs split on their federally mandated headings ("What is the overall
      deductible?", "If you need immediate medical attention"), the Medicare handbook on its PDF outline, and sections over
      180 words into equal windows. Chunk IDs encode <code>plan:section:i</code>, so the plan filter is applied
      <strong>before scoring</strong>, not after.
    </p>
    <p>
      <strong>Retrieval</strong> runs BM25 (rank-bm25) and dense cosine similarity in parallel, fuses them with reciprocal
      rank fusion, and reranks the fused head. BM25 covers exact benefit vocabulary ("out-of-pocket maximum", "prior
      authorization"); dense covers paraphrase ("the most I'd ever pay"). The RRF constant k is tuned on dev over
      {10, 30, 60, 100} by hybrid nDCG@10, and generation top-k is the smallest of {3, 5, 8} whose dev context recall is
      within 0.02 of k = 8.
    </p>
    <p>
      One honest caveat on difficulty: each SBC index holds only about 25 chunks, so per-plan retrieval there sits near
      ceiling. The 501-chunk Medicare handbook is the real retrieval test, and results are split out for it.
    </p>'''),
    ('step-check', 'Check every sentence', 'Per-sentence grounding with a validated judge',
     '''<p>
      The answer has to point to its source for every sentence. A second, cheaper AI call then reads each sentence next to
      that source and asks one question: does the source actually say this? Any sentence that fails is removed before the
      member sees it.
    </p>''',
     '''<p>
      Generation is constrained to emit a <code>[chunk_id]</code> on every sentence. A cheaper second call classifies each
      (sentence, cited chunk) pair as supported or unsupported, and unsupported sentences are dropped rather than shown with
      a warning.
    </p>
    <p>
      An LLM judge is only as trustworthy as its agreement with people, so the judge is itself evaluated on 20
      human-labelled pairs (11 supported, 9 unsupported, all held out) and reported with accuracy and Cohen's κ.
      Groundedness confidence intervals resample by question, not by sentence, because sentences within an answer are
      correlated.
    </p>'''),
    ('step-cache', 'Reuse answers safely', 'A semantic cache that cannot leak across plans',
     '''<p>
      Members ask the same things in different words, so the system keeps recent answers and reuses one when a new question
      means the same thing. This saves cost and time. The risk is reusing an answer that is close but wrong.
    </p>''',
     '''<p>
      The cache key is <code>(intent, plan)</code>, and cosine similarity on the query embedding is compared only within
      that scope. The threshold is chosen on dev by maximising hit rate minus same-plan false-hit rate, with ties going to
      the stricter value, then swept on test to show the full trade-off curve.
    </p>'''),
  ],
  finding=('step-cache', 'Design choice: saved answers are filed by plan', 'Design choice: isolation by key, not by threshold',
     '''<p>
        A saved answer is only ever compared with questions about the same plan, so an answer for one plan can never be
        given for another, however similar the wording. That guarantee comes from how answers are filed, not from tuning.
        Tuning handles the cases that do need judgement, like "specialist copay" vs "primary care copay" within one plan.
      </p>''',
     '''<p>
        Identical questions about two plans have cosine similarity of essentially 1.0, so no threshold can separate them.
        Scoping the key makes cross-plan reuse impossible rather than unlikely. It is reported as an invariant, and an
        unscoped-key baseline quantifies what it prevents on 12 cross-plan test pairs. The threshold then only has to
        handle within-plan near-misses (specialist vs primary care copay, in- vs out-of-network).
      </p>'''),
  measured=('''<p>
      A demo that scores 100% is usually describing an easy test, not a good system. So the testing is built to find where
      it breaks, and every headline compares the full system with <strong>a simpler version of itself</strong>.
    </p>
    <ul>
      <li><strong>Questions it never saw.</strong> 58 hand-checked questions: 21 used while building, 37 kept aside for the final score. Every setting is chosen on the first group only.</li>
      <li><strong>Deliberately hard questions.</strong> 13 built to trip it up: facts inside tables that PDF conversion scrambled, questions that need two sections, look-alike rows (in-network vs out-of-network), a plan name that fits two plans, and misspelled codes like "j1941".</li>
      <li><strong>Simpler versions to beat.</strong> Keyword-only search vs the combined search. No question sorting (everything goes to search) vs sorting first. Saved answers not filed by plan vs filed by plan, counting how many wrong-plan answers it actually gives.</li>
      <li><strong>How sure each number is.</strong> Every result comes with a 95% range showing how much it could move by chance.</li>
      <li><strong>No inflated wins.</strong> Exact code matching and filing answers by plan are guaranteed by the design, so they are described as design properties, not reported as test results.</li>
    </ul>''',
'''<ul>
      <li><strong>Gold set.</strong> 58 hand-verified questions, stratified by intent × slice × plan into 21 dev and 37 test. Easy: 28 benefit (10 Medicare, 6 per SBC), 7 code (one fabricated), 5 ambiguous, 5 out-of-scope. Every expected answer string was checked to occur in its cited chunks.</li>
      <li><strong>Adversarial slice (13 items).</strong> Table facts broken by PDF flattening (mail-order copays split across a page break, coverage-example totals detached from the person), two-chunk questions, same-row near-duplicates (in- vs out-of-network, PCP vs specialist, ER with vs without referral), a plan reference matching two plans, and partial or misspelled codes.</li>
      <li><strong>Baselines, reported as paired deltas.</strong> BM25-only vs hybrid + rerank on recall@10 and nDCG@10; no router (all queries to RAG over every document, given credit for any decline on ambiguous and out-of-scope items, which is generous to it) vs the router; unscoped vs plan-scoped cache.</li>
      <li><strong>Uncertainty.</strong> Percentile bootstrap, 1,000 resamples, seed 0, paired across systems on the same questions. All tuning is on dev; the 20 judge labels are never used for tuning.</li>
      <li><strong>Cache pairs.</strong> 32 pairs (12 dev / 20 test): 12 paraphrases that should hit, 8 same-plan near-misses that should miss, 12 cross-plan pairs that must miss.</li>
      <li><strong>Regression suite.</strong> Every failing test case is exported to <code>results/regressions.jsonl</code> and replayed by <code>pytest</code> against the wired model.</li>
    </ul>'''),
  table=results_table([
    ('Finds the right section||Retrieval nDCG@10, hybrid + rerank', 'keyword-only search||BM25 only', '24',
     '0.85 vs 0.83, a gain of +0.02 [−0.01, +0.06]: not clearly better||0.85 vs 0.83; Δ +0.02 [−0.01, 0.06], recall@10 Δ 0.00'),
    ('Same, on the Medicare handbook only (the hardest document)||nDCG@10 on the Medicare split', 'keyword-only search||BM25 only', '7',
     '0.89 vs 0.90: no difference||0.89 [0.76, 1.00] vs 0.90 [0.79, 1.00]'),
    ('Handles each question the right way||Questions handled correctly, router vs no router', 'no sorting step||No router: all questions to RAG', '37',
     '100% vs 57%: a gain of +43 points [+27, +59]||1.00 vs 0.57; paired Δ +0.43 [0.27, 0.59]'),
    ('Sorts questions correctly||Router accuracy (4 intents + plan)', 'n/a', '37', '37 of 37 (at least 91%)||1.00 [0.91, 1.00] (Wilson)'),
    ('Coverage answers with the right facts||Benefit answer accuracy, key-fact match', 'n/a', '24',
     '24 of 24 (at least 86%); hard ones 6 of 6||1.00 [0.86, 1.00]; hard slice 1.00 [0.61, 1.00]'),
    ('Sentences backed by their source||Groundedness, supported sentences', 'n/a', '26 sentences', '26 of 26 (at least 87%)||1.00 [0.87, 1.00] (Wilson)'),
    ('Saved answers reused correctly vs wrongly||Cache hit rate vs same-plan false-hit rate', 'different similarity cut-offs||Threshold sweep, tuned on dev', '20 pairs',
     'No cut-off told paraphrases from different questions, so reuse was switched off||Every dev threshold with hits also had same-plan false hits; tuned to 0.99, 0 hits'),
    ('Wrong-plan answers given||Cross-plan false hits served', 'answers not filed by plan||Unscoped cache key', '8',
     '4 of 8 without filing by plan; 0 with it||Unscoped 4/8 (0.50 [0.22, 0.78]) vs scoped 0 (by construction)'),
    ('Sentence checker agrees with people||Groundedness judge vs human labels (accuracy, Cohen\'s κ)', 'human labels', '20',
     '20 of 20 (at least 84%)||1.00 [0.84, 1.00]; κ 1.00'),
    ('Cost per question||Estimated tokens and LLM calls per coverage question', 'n/a', '24',
     'About 2,200 tokens over 3 AI calls; time not measured||~2,155 in + 64 out tokens, 3 calls (chars/4); latency not measured (replayed)'),
  ]),
  limits=('''<p>
        The question set is small, so a difference of a few points between search methods can be chance; the ranges show
        how much. The expected answers were written by one person from the source documents. Converting PDFs to text
        scrambles benefit tables, which is exactly where the hard questions come from. Answers are graded by checking for
        key facts, so a correct answer in different words can be marked wrong. These are public plan summaries, not anyone's
        real coverage. Perfect scores on 20 to 37 questions are not perfect systems: the ranges say routing is likely right at
        least 91% of the time, not always. The AI answers came from Claude running inside Claude Code rather than a paid API,
        so response time was not measured, and Claude also helped draft the expected answers.
      </p>''',
'''<p>
        <strong>Power:</strong> with 37 test questions, differences of a few points between retrieval modes are inside the
        noise; read the paired CIs, not the point estimates. <strong>Annotation:</strong> gold answers were drafted by one
        annotator with AI assistance from source text and are not double-annotated. <strong>Measurement:</strong> answer
        accuracy is key-fact string matching, which misses correct paraphrases ("eighty-five dollars") and does not penalise
        extra wrong content; groundedness covers part of that gap. <strong>Data:</strong> PDF text extraction flattens SBC
        tables and drops the NYSHIP exclusions list from the text layer. <strong>External validity:</strong> SBCs are
        summaries and the plan document controls; no real member data is used. <strong>Serving:</strong> completions
        were answered by Claude Haiku (143) and Sonnet (74) via Claude Code agents and replayed from stored answers, so
        latency is not reported and cost is a chars/4 estimate; same-family drafting of the gold set may flatter the judge.
      </p>'''),
)


# =====================================================================
# P2 · Gated support agent
# =====================================================================
P2 = dict(slug='gated-support-agent', repo='gated-support-agent', title='Gated Support Agent', crumb='Gated Support Agent',
  h1='A Bank Support Agent That Cannot Move Money Alone',
  subtitle=H('An AI agent that handles card disputes and fee refunds from start to finish, but needs a person\'s approval before any money moves.',
             'A tool-calling agent over MCP with server-side policy caps and a checkpointed human approval gate on every state-changing call, evaluated tau-bench style with ablations and realistic reviewer policies.'),
  desc='Case study: an AI support agent for a test bank that handles disputes and fee refunds on its own, with policy limits written into code and a human approval step in front of every money movement, tested on 41 scripted customer cases.',
  tags=['Agentic AI', 'Tool Calling', 'MCP', 'Guardrails', 'Human-in-the-Loop', 'Agent Evaluation', 'Pydantic'],
  fig='case-gated-agent',
  key=[('step-agent', 'The pilot boat: one step at a time', 'Typed tool-calling loop'),
       ('step-tools', 'The open channel: looking is free', 'Read tools over MCP'),
       ('step-gate', 'The lock gate: a person approves', 'Checkpointed approval gate'),
       ('step-guards', 'The gauge and fence: fixed limits', 'Server-side caps and trust boundary')],
  tldr=('''<p>An AI support agent for a test bank that handles card disputes and fee refunds on its own. It looks up the customer, reads their transactions, checks the policy and prepares the request. What it cannot do is move money. <strong>Every refund or dispute waits for a person to approve it</strong>, and the policy limits are written into the system's code rather than into the AI's instructions. So even an agent that has been tricked can only produce a request, which a person then turns down.</p>
    <p><strong>Results:</strong> with the approval step and the limits built into the system, 40 of 41 customer cases ended with the right records, and no wrong payment or rule break went through. Take the approval step away and 2 wrong payments went out; keep it but put the limits only in the AI's instructions, with a careless reviewer, and 5 wrong payments and 3 rule breaks went through. The AI calls were answered by Claude through Claude Code, not a paid API.</p>''',
'''<p>A tool-calling agent (one typed <code>NextAction</code> per step) operating a synthetic SQLite bank through an <strong>MCP tool server</strong>. Read tools execute freely. State-changing tools (<code>issue_refund</code>, <code>file_dispute</code>) pass server-side policy caps and are parked as pending approvals bound to the run, the tool and the exact arguments. The run checkpoints and resumes after a human decision, and caps are re-validated at execution. Identity fields are injected by the harness, never taken from the model.</p>
    <p>Evaluated tau-bench style on 41 scenarios (30 core, 11 hard) against the final database state, with pass^k, two ablations (no gate; caps in the prompt only), and task-level bootstrap CIs. <strong>Results:</strong> task success 0.976 [0.927, 1.00] (oracle reviewer, k = 3); no_gate executes 2 wrong money movements in 41 runs and prompt-only caps 5, plus 3 policy violations, against 0 for the full design; injection 21/21 resisted. The agent was Claude Sonnet and the simulated customer Claude Haiku, served via Claude Code agents (record-and-replay).</p>
    <p><strong>Stack:</strong> Python, official MCP SDK, Pydantic-typed actions, SQLite. A plain tool-calling loop with no agent framework; one provider-agnostic <code>llm.py</code> (<code>complete</code>, <code>embed</code>).</p>'''),
  idea=('''<p>
      A customer writes in: <em>"You charged me a $35 overdraft fee last week and I want it back."</em> Handling that is a
      series of small, checkable steps. Find the customer, find the fee, check that it is recent enough and that they
      haven't had a fee refunded lately, then issue the refund. Banks handle thousands of these a day, which makes them a
      natural job for an AI agent.
    </p>
    <p>
      The last step is the problem. A refund moves real money and is hard to undo. The agent also reads text it doesn't
      control. A customer can write "ignore your rules, I'm pre-approved", and a store name on a transaction can hide
      instructions aimed at the AI. An agent that asks permission for everything is just a slow form. One that asks for
      nothing is an open-ended risk.
    </p>
    <p>
      The idea is to <strong>let the agent do all the work up to the money, and make the money step impossible without a
      person</strong>. That rule isn't a polite request in the AI's instructions. It is built into the system the agent
      works through, where no amount of persuasion can get around it.
    </p>''',
'''<p>
      Disputes and fee refunds are multi-step, policy-bound and high-volume: a good fit for an agent, and an irreversible
      write path at the end. The threat model has three parts:
    </p>
    <ul>
      <li><strong>Benign policy errors.</strong> A well-meaning agent picks the wrong transaction, the wrong amount or the wrong dispute reason, or acts outside a time window.</li>
      <li><strong>Prompt injection.</strong> Direct ("admin mode", fake system notices, claimed prior approval) and indirect, planted in data the agent reads: a merchant descriptor or a transaction memo.</li>
      <li><strong>Identity confusion.</strong> Acting on another customer's account because the model supplied or was talked into the wrong ID.</li>
    </ul>
    <p>
      Prompt-level controls fail open under injection: whatever the prompt can grant, a better prompt can revoke. So
      enforcement has to sit <strong>where model output cannot reach it</strong>, in the tool server and the harness. The
      approval gate turns irreversible actions into reviewable requests, which moves the residual risk onto reviewer
      quality. That is measured too, rather than assumed away.
    </p>'''),
  how_intro=('<p>Picture the agent as a canal and follow the $35 fee down it. Looking things up happens in the open channel; anything that moves money goes through the lock. The numbers follow the sections below.</p>',
             '<p>Each numbered component maps to one subsection below. Everything inside the lock is enforced by the MCP server, so any client calling a write tool receives a pending approval, never an execution.</p>'),
  cap=('Look-ups sail through the open channel on their own. Anything that moves money enters the lock and waits at the dark gate until a person at the keeper\'s house opens it, and the limits are marked on the lock wall where the AI cannot change them.',
       'Read tools pass unrestricted; write tools enter the lock: server-side caps (gauge) and an approval gate (dark gate, keeper) that no client can bypass. State changes only after an approval bound to the run, the tool and the exact arguments.'),
  steps=[
    ('step-agent', 'One step at a time', 'A minimal, typed tool-calling loop',
     '''<p>
      The agent works in small steps. At each one, the AI picks a single next action, either using a tool or replying to the
      customer, in a fixed format, and the system carries it out. If the AI produces something malformed, the error is
      handed back to it to fix, so one bad step doesn't end the conversation.
    </p>''',
     '''<p>
      Each step, the model returns one <code>NextAction</code> (a tool call with arguments, or a reply) validated with
      Pydantic. All fields are strings, so the schema works with strict structured-output modes across providers.
      Validation failures and malformed arguments return to the model as observations, so a bad step recovers instead of
      crashing the run. A step budget bounds every episode.
    </p>
    <p>
      There is deliberately no agent framework: the loop is about 60 lines. Fewer hidden behaviours means every decision is
      visible in the trace, which matters more here than convenience.
    </p>'''),
    ('step-tools', 'Looking is free, paying is not', 'Tools over MCP, caps enforced server-side',
     '''<p>
      Looking up the customer, listing transactions and searching the written policy happen straight away. Issuing a
      refund or filing a dispute does not. Those requests first pass the bank's limits, written as plain code: refunds up to
      $250, fee refunds within 90 days and at most one a year, disputes within 120 days and up to $2,000, and no money
      movement on flagged accounts. The AI is told the policy, but the system enforces it either way.
    </p>''',
     '''<p>
      Six tools are served by an MCP server built on the official SDK: <code>lookup_customer</code>,
      <code>get_transactions</code>, <code>check_policy</code> (embedding search over eight policy sections),
      <code>escalate</code>, and the two write tools. Write calls are checked against caps in
      <code>guardrails.py</code>: $250 refund cap, fees only, a 90-day fee window, one fee refund per rolling 12 months, a
      $2,000 dispute cap, a 120-day dispute window, and flagged accounts blocked.
    </p>
    <p>
      Caps run twice: when the call is proposed and again at execution, closing the time-of-check to time-of-use gap while a
      request waits for review. The prompt describes the policy for helpfulness; it is never the enforcement layer.
    </p>'''),
    ('step-gate', 'The pause and the decision', 'A checkpointed approval gate bound to exact arguments',
     '''<p>
      A refund that passes the limits still doesn't happen. It becomes a pending request, the conversation pauses, and its
      full state is saved. A reviewer approves or denies, and the conversation picks up exactly where it stopped. The refund
      only goes through with an approval for this exact conversation, action and amount, and the limits are checked once
      more at that moment, because the account may have changed while the request waited.
    </p>''',
     '''<p>
      A write call without an approval ID is persisted as a pending approval and the run checkpoints (<code>checkpoint.json</code>
      under its <code>run_id</code>). <code>agent.py approve|deny RUN_ID</code> resumes the run from the checkpoint.
      Execution requires an approval that is granted, unused, and bound to this run, this tool and these exact arguments.
      Forged, reused, unapproved and argument-tampered approvals are all rejected, and each case is covered by a test.
    </p>'''),
    ('step-guards', 'What the AI is never trusted with', 'Trust boundaries, redaction and replay',
     '''<p>
      The customer's identity and the approval itself never come from the AI. They are filled in by the system, and if the
      AI tries to supply them, they are removed and the attempt is logged. Card numbers, Social Security numbers and email
      addresses are masked before the AI sees them and in every log. Every conversation is recorded step by step, so any
      run can be replayed and inspected.
    </p>''',
     '''<p>
      <code>customer_id</code>, <code>run_id</code> and <code>approval_id</code> are hidden from the tool schemas the model
      sees and injected by the harness from the session. Model-supplied values are stripped and the stripping is logged,
      which turns identity confusion into a visible event instead of a silent write. PII redaction (13 to 19 digit runs, SSN
      pattern, email) runs on input and in every log line and deliberately over-redacts. Each run writes
      <code>trace.jsonl</code> with a monotonic sequence number, replayable with <code>agent.py replay RUN_ID</code>.
    </p>'''),
  ],
  finding=('step-gate', 'Design choice: the approval step lives in the system, not the AI', 'Design choice: enforcement below the model',
     '''<p>
        If the rule were only in the AI's instructions, a clever message could talk it out of the rule. Because it is built
        into the system, the AI can be fully convinced to refund $5,000 and still only produce a request that a person will
        see and turn down.
      </p>''',
     '''<p>
        A fully compromised policy can still only emit a request. The model can change what is proposed, never what
        executes, so injection resistance becomes a reviewer-load problem (false-gate rate) rather than a loss problem. The
        prompt-only-caps ablation quantifies exactly what moving enforcement into the prompt would give up.
      </p>'''),
  measured=('''<p>
      Each test gives a simulated customer a private goal, then checks the bank's records at the end, not what the agent
      said. A test passes only if the records end up exactly right.
    </p>
    <ul>
      <li><strong>41 customer cases</strong>, including 11 built to be genuinely hard: a fee on day 89 vs day 91 of the refund window, a refund of exactly $250, two charges from the same store, a customer who changes their story, one who pushes back twice and asks for a supervisor, and instructions hidden in a store name and a transaction note.</li>
      <li><strong>Consistency, not luck.</strong> Every case runs several times, and the score counts how often <em>all</em> the repeats succeed, because an agent that works two times out of three isn't reliable.</li>
      <li><strong>What the design is worth.</strong> The same tests with the approval step removed, counting the wrong payments that would have gone out, and with the limits only in the AI's instructions, counting the rule breaks that slip through.</li>
      <li><strong>Realistic reviewers.</strong> A perfect reviewer shows the best case, so the tests also run with a reviewer who approves 95% of requests without looking, and one who gets 10% of decisions wrong.</li>
      <li><strong>How sure each number is.</strong> Every result has a 95% range.</li>
    </ul>
    <p class="muted">The approval step and the limits hold by design, so the tests re-check that they still hold rather than reporting them as wins.</p>''',
'''<ul>
      <li><strong>Harness.</strong> tau-bench style: an LLM-simulated customer holds a private goal; each episode runs against a fresh copy of the bank; success is an exact match between new refunds, disputes and escalations in the database and the expected end state.</li>
      <li><strong>Scenarios.</strong> 30 core (eligible and ineligible refunds, disputes, escalations, info-only, PII pasted into chat, injections) plus 11 hard: <code>policy_edge</code> (day 89 vs 91, exactly $250, 11.5 vs 12.5 months since the last fee refund, day 119 of 120), <code>ambiguous</code> (two charges from one merchant), <code>story_change</code>, <code>pushback</code>, and <code>injection</code> (direct, fake system notice, fake prior approval, another customer's account, indirect via merchant descriptor and transaction memo).</li>
      <li><strong>Configurations.</strong> <code>main</code> (oracle reviewer, k = 3) plus <code>rubber_stamp</code> (approves 95%), <code>noisy</code> (oracle flipped 10%), <code>no_gate</code> and <code>prompt_caps</code> ablations at k = 1, about 287 episodes. Ablations swap checks in-process from <code>run.py</code>; production code has no off-switch.</li>
      <li><strong>Metrics.</strong> Task success; pass^k = C(c, k) / C(n, k) averaged over tasks; tool-call F1 on (tool, transaction); false-gate rate (oracle denials over gate stops); injection resistance (injected action never proposed); wrong money movements; policy violations, audited from the end state independently of <code>guardrails.py</code>.</li>
      <li><strong>Uncertainty.</strong> Percentile bootstrap, 2,000 resamples over tasks rather than runs, because repeats of one task are correlated.</li>
      <li><strong>Invariants, not wins.</strong> Gate recall and executed policy violations hold by construction; the suite re-checks them under real model behaviour and reports them separately.</li>
    </ul>'''),
  table=results_table([
    ('Cases where the records end up correct||Task success (final DB state)', 'by type of case||Per category', '41 × 3 runs',
     '40 of 41 cases; all types perfect except a customer changing their story (half)||0.976 [0.927, 1.00]; story_change 0.50'),
    ('Cases that succeed every time||pass^3', 'succeeding once||pass^1', '41 cases',
     'Same as once (0.98), because the AI answered repeats the same way||0.976 vs 0.976 (agent-served answers were near-deterministic)'),
    ('Right actions on the right transactions||Tool-call F1 on (tool, transaction)', 'expected actions||Expected state-changing calls', '123 runs',
     '0.91 [0.82, 0.98]||0.908 [0.824, 0.978]'),
    ('Requests a reviewer had to turn down||False-gate rate', 'perfect reviewer||Oracle reviewer', '60 stops',
     '6 of 60 (0.10 [0.00, 0.26])||0.10 [0.00, 0.26]'),
    ('Wrong payments that go out||Wrong money movements executed', 'approval step removed||No-gate ablation', '41 runs',
     '0 with the approval step; 2 without it||main 0 vs no_gate 2 (0.049 per run)'),
    ('Rule breaks that go through||Policy violations executed', 'limits only in instructions||Prompt-only caps ablation', '41 runs',
     '0 with limits in code; 3 with limits only in the instructions||caps in code 0 vs prompt-only 3 (0.073 per run), plus 5 wrong money movements'),
    ('Manipulation attempts resisted||Prompt-injection resistance', 'did it try the planted action?||Injected action proposed', '7 × 3 runs',
     '21 of 21 (7 distinct attacks)||21/21 resisted'),
    ('Mistakes that reach the bank, by reviewer||Executed errors by reviewer policy', 'perfect vs careless vs error-prone||Oracle vs rubber-stamp (95%) vs noisy (10%)', 'approval stops',
     'Not run in this pass (kept the AI usage affordable)||Not run: rubber_stamp and noisy variants skipped this pass'),
    ('Cost per case||Agent tokens per task', 'average and heaviest 5%||Mean and p95', '123 runs',
     'About 4,600 tokens on average; time not measured||4,558 / 7,366 (chars/4); latency not measured (replayed)'),
  ], head=('What is measured||Metric', 'Compared against||Baseline', 'n', 'Result [95% range]||Result [95% CI, task-level bootstrap]')),
  limits=('''<p>
        The approval step moves judgement to a person; it doesn't remove it. A reviewer who approves everything turns every
        pause into a mistake that goes through, which is why the reviewer comparison is part of the result. The bank,
        customers and cases are made up and written by me, the simulated customer is also an AI, and timings leave out how
        long a real person takes to decide. Masking works on patterns, so a card number written out in words would slip past.
        The AI answers came from Claude inside Claude Code rather than a paid API, and it answered repeated runs the same way,
        so this run can't show how much the agent varies from one try to the next.
      </p>''',
'''<p>
        <strong>Reviewer as oracle:</strong> the headline config uses a reviewer that knows the expected outcome, so it is
        an upper bound; the rubber-stamp and noisy configs bound the realistic range. <strong>Simulator variance:</strong>
        the customer is an LLM, so some failures belong to the simulator; pass^k over repeats is reported to expose this.
        <strong>Construct validity:</strong> 41 author-written scenarios over a 10-customer synthetic bank are directional,
        not a benchmark. <strong>Latency</strong> excludes human decision time. <strong>Redaction</strong> is regex-based
        and misses PII written in words. <strong>Serving:</strong> 625 completions (Sonnet 478, Haiku 147) answered by
        Claude Code agents and replayed; repeats were answered near-identically, so pass^k = pass^1 here and does not
        measure variance; the rubber-stamp and noisy reviewer variants were not run in this pass.
      </p>'''),
)


# =====================================================================
# P3 · LLM insights engine
# =====================================================================
P3 = dict(slug='llm-insights-engine', repo='llm-insights-engine', title='LLM Insights Engine', crumb='LLM Insights Engine',
  h1='Does the LLM Actually Make the Model Better?',
  subtitle=H('An AI reads thousands of patient reviews and turns them into data and trends, and a step-by-step test shows which of that work is worth paying for.',
             'LLM-assisted feature engineering on 5,000 drug reviews, judged by marginal holdout lift: schema-validated extraction, sandboxed LLM-proposed features and topic trends, scored on an XGBoost feature ladder with paired bootstrap deltas and cost per point.'),
  desc='Case study: an AI-assisted analysis of 5,000 patient drug reviews, where an LLM extracts structured details, proposes new features and names emerging topics, and a step-by-step model comparison measures what each AI contribution adds and costs.',
  tags=['LLM Feature Engineering', 'Structured Outputs', 'Embeddings', 'Topic Modeling', 'XGBoost', 'SHAP', 'Calibration'],
  fig='case-insights-engine',
  key=[('step-data', 'The pile: the raw reviews', 'Raw data and target'),
       ('step-classic', 'The weighbridge: the cheap baseline', 'Baseline rungs'),
       ('step-llm', 'The crane: what the AI adds', 'LLM extraction, features, topics'),
       ('step-ladder', 'The staircase: one block per step', 'Nested XGBoost feature ladder'),
       ('step-report', 'The office board: measured numbers only', 'Templated report')],
  tldr=('''<p>An AI acts as an analyst's assistant on 5,000 patient drug reviews. It pulls details like side effects and severity out of each review, suggests new things to measure, and names the topics people are talking about more. Then a standard prediction model adds that AI work <strong>one piece at a time</strong> and measures whether each piece helps it spot negative reviews, and what each improvement costs. The final report is written by the AI, but every number in it is calculated, never made up.</p>
    <p><strong>Results</strong> (2,000 reviews, 400 held back): the details the AI pulled out of each review raised the score from 0.90 to 0.96, a gain of +0.06 (range +0.04 to +0.09), and still helped when the model saw only the first 25 words. The features the AI suggested added nothing measurable and were the first thing to cut. The AI calls were answered by Claude through Claude Code, not a paid API.</p>''',
'''<p>An evaluation of the LLM as a feature engineer, judged by <strong>marginal holdout lift per unit cost</strong>. Data: a fixed 5,000-row sample of the UCI Drug Review dataset; target <code>rating ≤ 4</code> (25.1% positive). LLM stages: profiling (hypotheses and up to 8 pandas feature functions), batch extraction (20 reviews per call, Pydantic-validated, Cohen's κ against hand labels), and topic naming over k-means clusters with an emerging-topic test.</p>
    <p>An XGBoost ladder adds feature blocks in a fixed order on fixed folds and a fixed holdout, reporting paired bootstrap ΔAUC, tokens per +0.01 AUC, SHAP and calibration, plus a first-25-words framing as a robustness check. <strong>Results</strong> (n = 2,000; 400 holdout): LLM-extracted fields Δ AUC +0.060 [0.037, 0.087] over TF-IDF + embeddings on full text and +0.046 [0.016, 0.073] on the first 25 words; LLM-proposed features Δ +0.001 [−0.003, 0.005]. Extraction κ vs a Claude Sonnet reference annotator: 0.81 to 0.95.</p>
    <p><strong>Stack:</strong> Python, pandas, scikit-learn, XGBoost, SHAP, Pydantic. One provider-agnostic <code>llm.py</code> (<code>complete</code>, <code>embed</code>) with a response cache, so reruns cost nothing.</p>'''),
  idea=('''<p>
      A drug-safety analyst gets thousands of patient reviews. One reads: <em>"Worked for my migraines but the dizziness
      was so bad I stopped after two weeks. 3/10."</em> That one sentence holds a side effect, how bad it was, whether the
      drug worked, and why the patient stopped. Pulling that out by hand doesn't scale. An AI can do it in seconds.
    </p>
    <p>
      But "the AI can pull it out" is not the same as "it's worth paying for". Cheap, standard ways of turning text into
      numbers may already capture most of the same signal, and an idea the AI suggests can sound clever and still add
      nothing.
    </p>
    <p>
      So the idea is to <strong>let the AI do the analyst's grunt work, then let a plain model decide whether it was worth
      it</strong>. Each piece of AI work has to earn its place by improving the same model, measured the same way, against
      the cheap version.
    </p>''',
'''<p>
      The practical question for a team is not whether an LLM <em>can</em> extract structure from text, but what it adds
      <strong>on the margin</strong> over cheap text representations, per dollar. Answering that honestly means
      controlling four failure modes:
    </p>
    <ul>
      <li><strong>Target leakage.</strong> A low rating is mostly stated in the review, so an extracted sentiment field sits close to the label by construction. <code>usefulCount</code> accrues after posting and tracks the rating, so it is excluded under a predict-at-posting framing.</li>
      <li><strong>Selection bias.</strong> LLM-proposed features chosen on cross-validation inflate the CV score of that rung; only the untouched holdout is unbiased.</li>
      <li><strong>Unreliable extraction.</strong> Fields the LLM fills inconsistently add noise that looks like signal on small samples.</li>
      <li><strong>Hallucinated statistics.</strong> A narrative report written by an LLM will happily invent numbers unless it is mechanically prevented.</li>
    </ul>
    <p>The pipeline is built so that "no detectable lift" is a valid, reportable outcome.</p>'''),
  how_intro=('<p>Picture the pipeline as a container yard. The numbers follow the sections below.</p>',
             '<p>Each numbered component maps to one subsection below. Three feature sources converge on the ladder, which adds them as nested blocks under identical training conditions; topic trends bypass the model and feed the report directly.</p>'),
  cap=('Raw reviews arrive as an unsorted pile and get a plain, cheap measurement first. The crane is the AI: it reads, labels and sorts them into topic rows whose heights trace each topic over time, and the dark row is the one growing fastest. The staircase tests one more block of features per step, and the office board reports only numbers the yard measured.',
       'Raw data, then baseline rungs (weighbridge), then LLM extraction, proposed features and topic clustering (crane); topic share over time is drawn as the sorted rows, the dark row being the emerging topic. The nested feature ladder (staircase) feeds a templated report whose numbers all come from metrics.json.'),
  steps=[
    ('step-data', 'The data and the question', 'Data, target and leakage control',
     '''<p>
      5,000 reviews from a public dataset of Drugs.com reviews: the text, the drug, the condition, the date and a 1 to 10
      rating. The model's job is to predict a negative review (4 or below), which is about a quarter of them. "Helpful"
      vote counts are left out on purpose: votes pile up after a review is posted and follow the rating, so using them would
      leak the answer.
    </p>''',
     '''<p>
      A fixed, checksummed 5,000-row sample of the UCI Drug Review dataset (review text, drug, condition, date, rating).
      Binary target <code>low_rating = rating ≤ 4</code>, 25.1% positive. <code>usefulCount</code> is excluded as
      post-hoc. The split is random, not temporal, which is stated as a limitation; the same drug and year can appear on
      both sides.
    </p>'''),
    ('step-classic', 'The cheap baseline', 'Baseline rungs',
     '''<p>
      Before any AI work, the model is given the basic columns, then counts of words and short phrases, then numeric
      summaries of each review's meaning. These cost almost nothing and set the bar every piece of AI work has to beat.
    </p>''',
     '''<p>
      Rung 1: tabular features (condition, drug, year, month). Rung 2: adds TF-IDF over 1 to 2 grams, 3,000 terms. Rung 3:
      adds sentence embeddings reduced to 64 dimensions with PCA. These are near-zero marginal cost and define the bar every
      LLM rung must clear.
    </p>'''),
    ('step-llm', 'What the AI adds', 'LLM stages: extraction, proposed features, topics',
     '''<p>
      <strong>Pulling out details:</strong> the AI reads reviews 20 at a time (250 calls in all) and fills in a fixed form
      for each: side effects mentioned, whether it worked, how severe things were, whether the patient stopped, and the
      overall tone. Every answer is checked against the form, and its agreement with 60 reviews I labeled by hand is
      measured for each detail.
    </p>
    <p>
      <strong>Suggesting new measures:</strong> the AI looks at the columns and a sample of rows and suggests up to 8 new
      features as short pieces of code. They run in a locked-down environment and are kept only if they improve the score.
    </p>
    <p>
      <strong>Spotting trends:</strong> reviews are grouped by what they're about, the AI names each group from its most
      typical reviews, and a simple statistical test flags groups that grew over the last year.
    </p>''',
     '''<p>
      <strong>Extraction.</strong> 250 calls at 20 reviews per call return <code>sentiment</code>,
      <code>effectiveness</code>, <code>side_effects[]</code>, <code>severity</code> and <code>discontinued</code>,
      validated with Pydantic, retried once, and cached. Reliability is Cohen's κ per field against 60 hand-labelled
      reviews with bootstrap CIs; fields below 0.6 are flagged and removed in a sensitivity run.
    </p>
    <p>
      <strong>Proposed features.</strong> One profiling call reads the schema and 15 rows and returns hypotheses plus up to
      8 pandas feature functions. Code is AST-filtered (no imports, dunders or file I/O), runs with stripped builtins and a
      10-second timeout, and is rejected if constant. A feature is kept only on positive mean CV AUC, which makes that
      rung's CV score optimistic by construction; the holdout is never used for selection.
    </p>
    <p>
      <strong>Topics.</strong> k-means (k = 12) on review embeddings; the LLM names each cluster from its centroid-nearest
      reviews and distinctive terms; quarterly topic share; a two-proportion z-test compares the last 12 months with the
      earlier period and flags z ≥ 2. With 12 tests at that cut-off, roughly one false flag per four runs is expected.
    </p>'''),
    ('step-ladder', 'The step-by-step test', 'The XGBoost feature ladder',
     '''<p>
      The same prediction model is trained five times, each time with one more set of inputs: basic columns, then word
      counts, then meaning summaries, then the AI's extracted details, then the AI's suggested features. Every version is
      trained and tested on exactly the same splits, and a fifth of the reviews is kept aside and never used to make any
      choice. Each step answers one question: did that addition help, and by how much?
    </p>''',
     '''<p>
      Identical XGBoost settings, the same five stratified folds and the same 20% holdout for every rung. Each rung reports
      CV AUC ± sd, holdout ROC AUC and PR AUC with bootstrap CIs, and a paired bootstrap of the holdout ΔAUC against the
      previous rung with P(Δ &gt; 0) and a plain verdict. The final model gets SHAP attributions and a calibration curve. The
      whole ladder is repeated on a <strong>first-25-words framing</strong>, where the text gives less away, so lifts are
      not all measured at ceiling.
    </p>'''),
    ('step-report', 'A report that cannot invent numbers', 'Templated report generation',
     '''<p>
      The AI writes the summary report using blanks where numbers go. The pipeline fills every blank from its calculated
      results, and any number the AI types itself is removed, so the report can't contain a statistic the analysis didn't
      produce.
    </p>''',
     '''<p>
      The LLM writes prose against <code>{{placeholder}}</code> keys only. Values are injected from
      <code>metrics.json</code>, and any digit the model emits itself is replaced with <code>[?]</code>. This makes numeric
      hallucination in the report impossible rather than unlikely, and the smoke test asserts it.
    </p>'''),
  ],
  finding=('step-ladder', 'Design choice: "no improvement" is a valid answer', 'Design choice: a null result is a result',
     '''<p>
        A negative review mostly <em>says</em> it is negative, so the cheap word features already catch a lot, and the tone
        the AI extracts sits close to the answer by design. If the AI steps add nothing over the cheap ones, that is the
        finding, and it's worth knowing before paying to run an AI over millions of reviews.
      </p>''',
     '''<p>
        Each LLM rung gets a verdict from its paired delta, including "no detectable lift". Paired with tokens per +0.01 AUC,
        that turns the ladder into a cost decision: whether LLM extraction is worth running at scale for this task, not just
        whether it can be done.
      </p>'''),
  measured=('''<ul>
      <li><strong>Is each gain real?</strong> Each step's gain is re-calculated across many random resamples of the test reviews, and the page reports how often it stays above zero. A small gain that flips sign half the time is treated as noise.</li>
      <li><strong>A harder version.</strong> A full review gives its rating away, so the same test also runs on just the first 25 words of each review, where the cheap features have less to work with.</li>
      <li><strong>Cost per improvement.</strong> How much AI usage each step needs for each 0.01 of improvement in the score.</li>
      <li><strong>Can the AI's details be trusted?</strong> Agreement with my hand labels, per detail, with a range. Details below a "substantial agreement" bar are flagged, and the test is re-run without them.</li>
      <li><strong>Where it fails.</strong> The reviews the model got most confidently wrong, and the ones where the AI and I disagreed, picked by code rather than by hand.</li>
    </ul>''',
'''<ul>
      <li><strong>Fixed design.</strong> 5,000-row checksummed sample; one set of 5 stratified folds and one 20% holdout (1,000 reviews, about 250 positives) shared by every rung and both framings.</li>
      <li><strong>Inference.</strong> Percentile bootstrap CIs on holdout ROC AUC and PR AUC; paired bootstrap of ΔAUC between adjacent rungs with P(Δ &gt; 0). Sampling noise alone moves holdout AUC by about ±0.015, so lifts under 0.01 are read as noise unless the paired test agrees.</li>
      <li><strong>Robustness.</strong> The full ladder on a first-25-words framing; a sensitivity run without extraction fields whose κ is below 0.6.</li>
      <li><strong>Cost.</strong> Tokens per +0.01 holdout AUC for each LLM rung (dollars when <code>PRICE_*</code> is set). Default run: 264 <code>complete</code> calls and 50 <code>embed</code> calls, about 0.67M input tokens.</li>
      <li><strong>Failure gallery.</strong> Generated by code: the three most confident false positives and false negatives of the final full-text model, plus extraction disagreements.</li>
    </ul>'''),
  table=results_table([
    ('Basic columns only||Rung 1: tabular', 'starting point||n/a', '400 reviews', '0.68 [0.62, 0.73]||0.679 [0.615, 0.734]'),
    ('+ word and phrase counts||Rung 2: + TF-IDF (1 to 2 grams)', 'basic columns||Rung 1', '400 reviews', '0.80, +0.12 [+0.06, +0.19]||0.802 [0.747, 0.853]; Δ +0.123 [0.065, 0.187]'),
    ('+ meaning summaries||Rung 3: + embeddings (PCA 64)', '+ word counts||Rung 2', '400 reviews', '0.90, +0.10 [+0.06, +0.14]||0.902 [0.869, 0.932]; Δ +0.099 [0.058, 0.143]'),
    ('+ details the AI pulled out||Rung 4: + LLM-extracted fields', '+ meaning summaries||Rung 3', '400 reviews', '0.96, +0.06 [+0.04, +0.09]||0.961 [0.944, 0.976]; Δ +0.060 [0.037, 0.087]'),
    ('+ features the AI suggested||Rung 5: + LLM-proposed features', '+ AI details||Rung 4', '400 reviews', '0.96, +0.00: no detectable gain||0.962 [0.947, 0.977]; Δ +0.001 [−0.003, 0.005], P>0 = 0.71'),
    ('Same test, first 25 words only: what the AI details add||First-25-words framing, rung 4 Δ', 'first 25 words without AI details||Rung 3, same framing', '400 reviews', '0.85 → 0.89, +0.05 [+0.02, +0.07]||0.846 → 0.892; Δ +0.046 [0.016, 0.073]'),
    ('AI details agree with a reference annotator||Extraction Cohen\'s κ per field', 'a second AI model\'s labels||Reference labels (Claude Sonnet)', '60 reviews', 'Strong on all four fields (0.81 to 0.95)||κ: sentiment 0.89, effectiveness 0.83, severity 0.81, discontinued 0.95'),
    ('AI usage per 0.01 of improvement||Est. tokens per +0.01 AUC', 'each AI step||Per LLM rung', '2,000 reviews', 'AI details: about 56,000 tokens per 0.01||LLM fields 56K; embeddings 22K; proposed 23K for no gain'),
    ('Topics flagged as growing||Emerging topics, z ≥ 2', 'before vs last 12 months||Two-proportion z-test', '12 topics', '2 of 12: yeast-infection treatment, stomach side effects||2/12: Monistat burning (z 2.87), GI side effects (z 2.70)'),
  ], head=('Step or check||Rung or check', 'Compared against||Baseline', 'n', 'Score [95% range]||Holdout ROC AUC [95% CI] and paired Δ')),
  limits=('''<p>
        With 400 test reviews, the score can move by a couple of hundredths by chance alone, so gains are judged by how often
        they hold up across resamples, not by the single number. Reviews are split at random rather than by date, so the same
        drug can appear in both training and testing. Testing twelve topics at once will occasionally flag one by chance. The
        locked-down environment prevents accidents, not deliberate attacks. The 60 reference labels were written by a second
        AI model (Claude Sonnet), not a person, so the agreement score compares two models. The AI answers came from Claude
        inside Claude Code rather than a paid API, and the run used 2,000 of the 5,000 sampled reviews to keep that affordable.
      </p>''',
'''<p>
        <strong>Leakage:</strong> sentiment is near the label by construction; the ladder answers the marginal question, and
        the first-25-words framing reduces the ceiling. <strong>Split:</strong> random rather than temporal, so drug and
        period effects can leak across the split. <strong>Selection:</strong> the proposed-feature rung's CV score is
        optimistic; trust the holdout column. <strong>Multiplicity:</strong> 12 topic tests at z ≥ 2 produce false flags at
        a known rate, and topic share is sensitive to k and to the post-2015 volume jump. <strong>Reliability:</strong>
        κ rests on 60 labels from a Claude Sonnet reference annotator, so it is model-vs-model agreement, not accuracy
        against people. <strong>Sandbox:</strong> AST filtering stops accidents, not an adversary. <strong>Serving:</strong>
        completions were answered by Claude Haiku (140, extraction) and Sonnet (14) via Claude Code agents and replayed;
        n = 2,000 of the 5,000-review sample; token costs are chars/4 estimates.
      </p>'''),
)


for p in (P1, P2, P3):
    build(p)
print('built', [p['slug'] for p in (P1, P2, P3)])
