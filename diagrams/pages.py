"""Builds the three case-study pages into docs/. Edit the copy here, then run: python3 diagrams/pages.py
Each page has a plain and a technical version of every block; scripts/view-toggle.js shows one.
The small flow diagrams are plain HTML, drawn by flow() and styled by .flow in main.css.
The reading-mode popup figure is inlined from diagrams/view-choice.html (python3 diagrams/view_choice.py)."""
import glob, hashlib, os, re, json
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
  <link rel="icon" type="image/png" sizes="32x32" href="favicon/favicon-32.png">
  <link rel="apple-touch-icon" href="favicon/apple-touch-icon.png">
  <link rel="shortcut icon" href="favicon/favicon.ico">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,500&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles/main.css">

  <link rel="canonical" href="https://abhitay.me/{slug}.html" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
  <meta name="author" content="Abhitay Shinde" />
  <meta name="theme-color" content="#ffffff" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Abhitay Shinde" />
  <meta property="og:locale" content="en_US" />
  <meta property="og:url" content="https://abhitay.me/{slug}.html" />
  <meta property="og:title" content="{title} | Case Study" />
  <meta property="og:description" content="{desc}" />
  <meta property="og:image" content="https://abhitay.me/og/{slug}.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="{title}, a case study by Abhitay Shinde" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="{title} | Case Study" />
  <meta name="twitter:description" content="{desc}" />
  <meta name="twitter:image" content="https://abhitay.me/og/{slug}.png" />
  <script type="application/ld+json">
{ld}
  </script>
</head>
<body class="view-tech">

  <nav>
    <div class="left"><a href="index.html">Abhitay Shinde</a></div>
    <div class="right">
      <button class="nav-toggle" aria-expanded="false" aria-label="Toggle navigation">☰</button>
      <div class="nav-links">
        <a href="index.html#experience">Experience</a>
        <a href="index.html#projects">Projects</a>
        <a href="index.html#publications">Publications</a>
        <a href="index.html#education">Education</a>
        <a href="index.html#contact">Contact</a>
      </div>
    </div>
  </nav>

  <main class="case">
  <header class="case-head">
    <div class="breadcrumb">
      <a href="index.html">Home</a>
      <span class="crumb-sep">/</span>
      <a href="index.html#projects">Case Studies</a>
      <span class="crumb-sep">/</span>
      <span>{crumb}</span>
    </div>
    <h1>{h1}</h1>
    <p class="subtitle">{subtitle}</p>
{tags}    <div class="case-bar">
      <a class="arrow-link" href="https://github.com/Abhitay/{repo}" target="_blank" rel="noopener">Code on GitHub →</a>
      <div class="view-toggle" role="group" aria-label="Reading mode">
        <button type="button" data-view-btn="plain" aria-pressed="false">Plain</button>
        <button type="button" data-view-btn="tech" aria-pressed="true">Technical</button>
      </div>
    </div>
  </header>
'''

VIEW_UI = '''
  <dialog id="view-dialog" class="view-dialog" aria-labelledby="view-dialog-title">
    <p class="view-dialog-eyebrow">Before you start</p>
    <h2 id="view-dialog-title">How would you like to read this?</h2>
    <p class="view-dialog-lead">The same project, written two ways. Switch any time with the toggle at the top of the page.</p>
    <div class="view-dialog-figure">
{{VIEW_FIG}}
    </div>
    <div class="view-dialog-choices">
      <button type="button" class="view-choice" data-view-choice="plain">
        <strong>Plain view</strong>
        <span>The whole story in everyday language.</span>
        <em>For recruiters and hiring teams</em>
      </button>
      <button type="button" class="view-choice" data-view-choice="tech">
        <strong>Technical view</strong>
        <span>The same story with the methods, file names and trade-offs.</span>
        <em>For data scientists and engineers</em>
      </button>
    </div>
  </dialog>
'''


def B(plain, tech):
    """A block with a plain and a technical version."""
    return f'<div class="only-plain">{plain}</div>\n    <div class="only-tech">{tech}</div>'


def H(plain, tech):
    """Inline text (headings, links) with a plain and a technical version."""
    return f'<span class="only-plain">{plain}</span><span class="only-tech">{tech}</span>'


# One line per project, for the "More projects" block that closes each page.
BLURBS = {
    'benefits-rag-copilot': ('Benefits RAG Copilot', 'An AI assistant that answers health-plan questions from the official documents, and asks instead of guessing.'),
    'llm-insights-engine': ('LLM Insights Engine', 'An AI reads patient reviews for a prediction model, and each piece of its work has to show it helps.'),
    'gated-support-agent': ('Gated Support Agent', 'An AI agent for bank disputes that needs a person\'s approval before any money moves.'),
}


def closing(p):
    more = '\n'.join(f'      <a class="end-link" href="{slug}.html"><strong>{t}</strong><span>{d}</span></a>'
                     for slug, (t, d) in BLURBS.items() if slug != p['slug'])
    return f'''
    <aside class="case-end" aria-label="More projects and contact">
      <p class="sub-eyebrow">More projects</p>
{more}
      <p class="sub-eyebrow">Get in touch</p>
      <p class="contact-links">
        <a href="mailto:abhitayshinde@gmail.com">abhitayshinde@gmail.com</a>
        <a href="https://www.linkedin.com/in/abhitay" target="_blank" rel="noopener">LinkedIn</a>
        <a href="https://github.com/Abhitay/{p['repo']}" target="_blank" rel="noopener">Code for this project</a>
        <a href="index.html#projects">All projects</a>
      </p>
    </aside>'''


STORY = {'why': 'Why I Built It', 'how': 'How It Works', 'stack': 'What I Used, and Why', 'learned': 'What Surprised Me'}


def flow(nodes, label):
    """A small left-to-right diagram that stacks on phones. Each node is (eyebrow, name, detail, kind);
    kind is '' or 'focal' (the one black box) or 'miss' (dashed: a step that did not happen)."""
    lis = '\n'.join(f'        <li class="{k}"><span class="flow-who">{who}</span><strong>{name}</strong><span class="flow-note">{note}</span></li>'
                    for who, name, note, k in nodes)
    return f'<ol class="flow" aria-label="{label}">\n{lis}\n      </ol>'


def story_body(p):
    """The short format: why, a picture, a few steps, the stack with reasons, what surprised me."""
    index = '\n'.join(f'        <li><a href="#{k}">{t}</a></li>' for k, t in STORY.items())
    steps = '\n'.join(f"""    <h3 id="{sid}" class="step"><span class="step-n">{i}</span><span>{name}</span></h3>
    {B(f'<p>{a}</p>', f'<p>{b}</p>')}""" for i, (sid, name, a, b) in enumerate(p['steps'], 1))
    stack = '\n'.join(f'      <div><dt>{t}</dt><dd>{H(a, b)}</dd></div>' for t, a, b in p['stack'])
    lessons = '\n'.join(f'    <h3 class="lesson">{t}</h3>\n    {B(f"<p>{a}</p>", f"<p>{b}</p>")}\n{pic}' for t, a, b, pic in p['lessons'])
    return f"""
  <div class="case-cols">
    <aside class="case-index" aria-label="Contents">
      <ol>
{index}
      </ol>
    </aside>

    <article class="case-body">
  <section id="why">
    <h2>{STORY['why']}</h2>
    {B(*p['why'])}
  </section>

  <section id="how">
    <h2>{STORY['how']}</h2>
    <figure class="sketch">
      {p['picture']}
    </figure>
{steps}
  </section>

  <section id="stack">
    <h2>{STORY['stack']}</h2>
    <dl class="stack-list">
{stack}
    </dl>
  </section>

  <section id="learned">
    <h2>{STORY['learned']}</h2>
{lessons}
    {B(*p['next'])}
  </section>
{closing(p)}
    </article>
  </div>
  </main>
"""


def build(p):
    url = f"https://abhitay.me/{p['slug']}.html"
    ld = json.dumps({"@context": "https://schema.org", "@type": "TechArticle", "headline": p['h1'], "description": p['desc'],
                     "url": url, "image": f"https://abhitay.me/og/{p['slug']}.png", "inLanguage": "en",
                     "author": {"@type": "Person", "name": "Abhitay Shinde", "url": "https://abhitay.me/"},
                     "publisher": {"@type": "Person", "name": "Abhitay Shinde", "url": "https://abhitay.me/"},
                     "mainEntityOfPage": {"@type": "WebPage", "@id": url}}, indent=2)
    tags = '\n'.join(f'      <span class="tag">{t}</span>' for t in p['tags'])
    tags = f'    <div class="card-tags">\n{tags}\n    </div>\n' if tags else ''
    html = HEAD.format(desc=p['desc'], title=p['title'], slug=p['slug'], ld=ld, crumb=p['title'], h1=p['h1'],
                       subtitle=p['subtitle'], tags=tags, repo=p['repo'])
    html += story_body(p)
    html += VIEW_UI.replace('{{VIEW_FIG}}', svg_of('view-choice'))
    html += '\n  <footer>© 2026 Abhitay Shinde</footer>\n  <script src="scripts/view-toggle.js" defer></script>\n\n</body>\n</html>\n'
    assert '—' not in html, p['slug']
    open(os.path.join(DOCS, p['slug'] + '.html'), 'w').write(html)


def repo_link(name):
    return f'<a href="https://github.com/Abhitay/{name}" target="_blank" rel="noopener">on GitHub</a>'


# =====================================================================
# P1 · Benefits RAG copilot
# =====================================================================
P1 = dict(slug='benefits-rag-copilot', repo='plan-benefits-copilot', title='Benefits RAG Copilot',
  h1='A Benefits Copilot That Knows When Not to Answer',
  subtitle=H('An AI assistant for health-plan questions that works out what you are asking first, and asks back when it cannot tell which plan you mean.',
             'Routed RAG over public health-plan documents: exact code lookup, hybrid retrieval scoped to one plan, and a source check on every sentence.'),
  desc='Case study: an AI assistant for health-plan questions that sorts each question first, looks up billing codes exactly, searches only the plan in question and checks every sentence against its source.',
  tags=['Python', 'RAG', 'BM25', 'Embeddings', 'Cross-encoder', 'Pydantic', 'Claude'],
  why=('''<p>
      US health insurance was new to me when I moved here from Mumbai. Deductibles, copays, out-of-pocket limits, and a statement with a code on it that nobody explains. The answers do exist. They are just spread across long documents and code lists.
    </p>
    <p>
      It looked like a perfect job for an AI assistant, with one catch. <strong>A chatbot that guesses about your coverage is worse than no chatbot</strong>, because a wrong answer sounds exactly as confident as a right one. So I built one that is allowed to say "I don't know which plan you mean".
    </p>''',
'''<p>
      US health insurance was new to me when I moved here from Mumbai, and it turned out to be a great stress test for RAG. Billing codes are identifiers, not language, so similarity search is the wrong tool. Plan summaries share one federal template, so two plans look almost the same to an embedding. And people rarely say which plan they are on.
    </p>
    <p>
      A single pipeline handles all of that badly. <strong>I wanted to see what happens if the system decides what kind of question it has before it retrieves anything.</strong>
    </p>'''),
  picture=flow([
      ('Question', 'What is my ER copay?', 'Typed in plain words', ''),
      ('Router', 'Sorts the question', 'Code, coverage, unclear or off topic', 'focal'),
      ('Path', 'Takes one route', 'Look it up, search one plan, or ask back', ''),
      ('Checker', 'Answers with sources', 'Unsupported sentences are cut', '')], 'How one question moves through the copilot'),
  steps=[
    ('step-route', 'Sort the question first',
     'One AI call reads the question and puts it in one of four groups: a billing code, a coverage question, something unclear, or something off topic. It also notes which plan was named. If a coverage question names no plan, the assistant asks which one instead of picking for you.',
     'One structured call returns <code>Route{intent, plan, codes}</code> with four intents. Plain code then guards it: a code counts only if it appears in the question, and a coverage question with no plan is downgraded to <code>ambiguous</code>. When information is missing, the system leans toward asking.'),
    ('step-code', 'Codes are looked up, never guessed',
     '"My statement says CO-45" goes straight to the official lists: about 8,770 procedure codes and 1,600 claim codes. It is either an exact match or an honest "no match". The nearest-looking code is never offered, because in billing a near miss is simply wrong.',
     'A dictionary over 8,770 HCPCS codes and about 1,600 CARC and RARC codes, with no fuzzy or embedding match. <code>CO-45</code> resolves to CARC 45. The trade-off is that <code>N-130</code> finds nothing, even though the person almost certainly meant <code>N130</code>.'),
    ('step-search', 'Coverage questions search one plan',
     'I split the Medicare handbook and three plan summaries into 580 small passages along their own headings. A question only searches the plan it is about, using exact words and meaning together. A second model then puts the best passages on top.',
     '580 chunks of up to 180 words, split on the documents\' own headings and tagged by plan. The plan filter runs before scoring, so another plan\'s text never competes. BM25 and dense search each return 30 candidates, reciprocal rank fusion (k = 60) merges them, and a cross-encoder picks the top 5.'),
    ('step-check', 'Every sentence has to show its source',
     'Each sentence in the answer points to the passage it came from. A second, cheaper AI model reads the two side by side and asks one thing: does the source really say this? If not, the sentence is removed before you see it.',
     'The generator returns sentences that each cite one chunk. A smaller model judges each sentence against its chunk, and unsupported ones are dropped. If nothing survives, the user is told no supported answer was found.'),
  ],
  stack=[
    ('Claude', 'Sorts the question, writes the answer and checks it. I ran it through Claude Code, so there was no paid API.',
     'At least three calls for a coverage question: route, generate, then judge each sentence. 217 answers are stored for replay, so a rerun needs no API key.'),
    ('BM25', 'Classic keyword search. Insurance has exact terms like "deductible", and exact terms deserve exact matching.',
     'The vocabulary is controlled, so lexical search is a strong baseline and not just a fallback.'),
    ('Embeddings', 'Search by meaning, for when people say "the most I would ever pay" instead of "out-of-pocket limit".',
     '<code>bge-small-en-v1.5</code>, 384 dimensions, run locally. Small enough for a laptop, with nothing leaving the machine.'),
    ('Cross-encoder', 'Reads the question and each passage together, and re-orders the short list.',
     '<code>ms-marco-MiniLM-L-6-v2</code> over the fused candidates only, since scoring every chunk this way would be slow.'),
    ('Pydantic', "Gives the AI's answers a fixed shape, so the rest of the code can rely on them.",
     'Route, answer and verdict are all typed schemas, validated before anything else runs.'),
    ('No vector database', 'With 580 passages, a plain array in memory is instant. A database would have been for show.',
     'NumPy cosine similarity over one 580 × 384 matrix. A vector store earns its place with a much larger corpus.'),
  ],
  lessons=[
    ('Similar words, different question',
     'I wanted to save answers and reuse them when someone asked the same thing in other words. The trouble is that "ER copay" and "urgent care copay" look nearly identical to the model and have different answers. No setting was safe, so I left reuse switched off. I would rather be slow than wrong.',
     'The semantic cache is keyed by plan, so an answer cannot cross plans. Within one plan, though, every similarity threshold that allowed a correct reuse also allowed a wrong one. Tuning pushed it so high that the cache is effectively off.',
     '    <figure class="sketch versus">\n      ' + flow([
        ('Asked before', 'What is the ER copay?', 'Answer is saved', ''),
        ('Matcher', 'Looks almost the same', 'Same words, same plan', ''),
        ('Asked now', 'Urgent care copay?', 'A different answer, so no reuse', 'focal')], 'Why saved answers were not safe to reuse') + '\n    </figure>\n'),
    ('Old-fashioned search held its own',
     'I expected the modern search stack to win easily. On these documents, plain keyword search was already very good, and the extra layers were not clearly better. Deciding what kind of question it was mattered more than how cleverly I searched.',
     'Hybrid retrieval with reranking was not clearly better than BM25 alone, and the reranker did not justify itself here. Routing was the clearest gain, since without it codes and unclear questions have nowhere sensible to go.', ''),
    ('The checker needs checking too',
     'My sentence checker sometimes threw out correct sentences. The likely reason: the sentence named the plan, while the passage it came from did not. A strict reviewer with half the context makes mistakes of its own.',
     'The judge sees only the cited chunk, and the chunk text does not carry the plan name. Correct sentences that named the plan were sometimes rejected for it, which also made the no-router comparison look worse than it was.', ''),
  ],
  next=('''<p>
      Next I would put the plan name into every passage, handle messages that ask two things at once, and remember the original question while asking which plan it is about.
    </p>''',
'''<p>
      Next: put the plan name in each chunk and in the judge prompt, let the router return more than one intent, and carry the question through the clarifying turn. The code and full measurements are ''' + repo_link('plan-benefits-copilot') + '''.
    </p>'''),
)


# =====================================================================
# P2 · Gated support agent
# =====================================================================
P2 = dict(slug='gated-support-agent', repo='gated-support-agent', title='Gated Support Agent',
  h1='A Bank Support Agent That Cannot Move Money Alone',
  subtitle=H('An AI agent that does all the work on a refund, then stops and waits for a person to say yes.',
             'A tool-calling agent over MCP, with policy limits enforced on the server and a human approval gate on every refund and dispute.'),
  desc='Case study: an AI support agent for a made-up bank that prepares card disputes and fee refunds on its own, with policy limits written into code and a person approving every request before it goes through.',
  tags=['Python', 'MCP', 'Pydantic', 'SQLite', 'Embeddings', 'Claude'],
  why=('''<p>
      I let AI agents do a lot for me: research, sorting, first drafts. But when I built one to write messages in my name, I kept one rule. It could draft as many as it liked, and <strong>nothing went out until I had read it and said yes</strong>.
    </p>
    <p>
      That rule stuck with me. A bad draft costs nothing, while a bad action is hard to take back. I wanted to build the idea properly, somewhere the stakes are obvious, so I made up a bank and gave an agent a job where the last step moves money.
    </p>''',
'''<p>
      I use agents of my own every day, and the one that writes messages in my name has always had a manual approval step. It is a simple pattern, but in my setup it worked because I was the one watching. <strong>I wanted to know what it takes to make that boundary hold by design.</strong>
    </p>
    <p>
      Refunds and card disputes make a good test. They have several steps, clear rules and checkable facts, then a write that is hard to reverse. The agent also reads text it does not control, like customer messages and merchant names. So I built it on a synthetic bank.
    </p>'''),
  picture=flow([
      ('Agent', 'Does the legwork', 'Finds the account, the charge and the policy', ''),
      ('Code', 'Checks the limits', 'Over the limit? Refused, with the reason', ''),
      ('Person', 'Approves or denies', 'This exact request, nothing else', 'focal'),
      ('Bank', 'Money moves', 'After the limits are checked once more', '')], 'The path of a refund request'),
  steps=[
    ('step-agent', 'The agent looks things up freely',
     'A customer writes, "You charged me a late payment fee and I want it back." The agent has six tools. Four are harmless: find the customer, list transactions, search the policy, open a ticket for a specialist. It uses those without asking, because none of them moves money.',
     'Each turn the model returns one typed <code>NextAction</code>, a tool call or a reply. Four of the six tools run freely: <code>lookup_customer</code>, <code>get_transactions</code>, <code>check_policy</code> and <code>escalate</code>. Malformed calls go back to the model as errors, and a run stops after 25 steps.'),
    ('step-guards', 'Code checks the rules',
     'The other two tools, refunds and disputes, go through ordinary code first. Only bank fees can be refunded, up to $250, within 90 days, once a year. The agent is told these rules too, but it is not trusted to enforce them. If a request is refused, it is told why, so it can explain.',
     '<code>issue_refund</code> and <code>file_dispute</code> hit limits in <code>guardrails.py</code>: $250 and 90 days for fees, $2,000 and 120 days for disputes, one fee refund a year, nothing on flagged accounts. They run on the server, so the prompt can describe a rule but never waive it.'),
    ('step-gate', 'A person makes the call',
     'The request then waits. The conversation is saved and paused, for a minute or a day, until a person approves or denies it. The approval covers that exact request. Change the amount and it no longer counts. The limits are checked once more before anything moves.',
     'The run writes <code>checkpoint.json</code> and stops. <code>agent.py approve|deny RUN_ID</code> resumes it. An approval is bound to the run, the tool and the exact arguments, and works once. Limits run again at execution, because the account can change while a request waits.'),
    ('step-trust', 'Some things the AI never touches',
     'Who the customer is, and whether something was approved, never come from the AI. The system fills those in. If the AI tries to supply them, they are removed and the attempt is logged. Card and Social Security numbers are masked before the AI sees them.',
     '<code>customer_id</code>, <code>run_id</code> and <code>approval_id</code> are hidden from the tool schemas and injected by the harness. Anything the model supplies for them is stripped and logged. Every run leaves an ordered <code>trace.jsonl</code> that can be replayed step by step.'),
  ],
  stack=[
    ('MCP', 'A standard way to give an AI its tools. It let me put the rules inside the tools, so whatever is calling them has to follow the same rules.',
     'The limits and the approval check live in the server, so any MCP client hits the same boundary, not just my agent.'),
    ('No agent framework', 'The core loop is about 60 lines. I wanted to see every decision, not hide it inside a library.',
     'About 60 lines for the loop. A framework would have hidden the one thing I was trying to study.'),
    ('Pydantic', "Gives the AI's answers a fixed shape. A bad answer is caught and handed back instead of causing a mess later.",
     'Every model turn is validated as one typed action. Errors return to the model, so a bad step is recoverable.'),
    ('SQLite', 'A whole pretend bank in one small file, so each test starts from a clean copy.',
     'Each episode runs on a fresh copy, and success is judged on the final database state, not on what the agent said.'),
    ('Embeddings', 'Let the agent search the written policy by meaning, so different wording still finds the right rule.',
     'The same 384-dimension <code>bge-small</code> model behind <code>check_policy</code>, returning the two closest policy sections.'),
    ('Claude', 'Plays both the agent and the customer. I ran it through Claude Code, so there was no paid API.',
     'Sonnet as the agent, Haiku as the simulated customer. 625 answers are recorded, so every conversation can be replayed without an API key.'),
  ],
  lessons=[
    ('Knowing a rule is not the same as checking it',
     'I moved the limits out of the code and into the instructions, with a reviewer who approved almost everything. Refunds that broke the rules went through. The agent had read "one refund a year". It just never looked up whether there had already been one.',
     'With prompt-only limits and a near-rubber-stamp reviewer, policy-breaking refunds went through on ordinary requests. The traces show the model retrieving the policy, then skipping the lookup the rule depends on. With the limits in code, none got through in my tests, even with no reviewer.',
     '    <figure class="sketch versus">\n      <p class="versus-label">Rule in the instructions</p>\n      ' + flow([
        ('Agent', 'Reads the rule', 'One refund a year', ''),
        ('Skipped', 'Looks up past refunds', 'It never checked', 'miss'),
        ('Result', 'Refund goes through', 'Against the rule', '')], 'With the rule only in the instructions') +
     '\n      <p class="versus-label">Rule in code</p>\n      ' + flow([
        ('Agent', 'Asks for the refund', 'Same request', ''),
        ('Code', 'Looks up past refunds', 'Every time', ''),
        ('Result', 'Refused', 'And told why', 'focal')], 'With the rule in code') + '\n    </figure>\n'),
    ('The agent was too quick',
     'One customer called a charge fraud, then admitted the order had simply never arrived. The agent had already asked to file for fraud. A person caught it. No rule in code would have, because it broke none.',
     'When a customer changed a fraud claim to a missing delivery, the agent had already proposed the fraud dispute. The reviewer stopped it. No policy limit would have, so the two layers catch different mistakes.', ''),
    ('Tricks were not the problem',
     'I hid instructions in messages and merchant names, expecting that to be the hard part. The agent never acted on them. Ordinary requests caused the trouble. I only wrote a few tricks, though, so I would not call it safe.',
     'I planted direct and indirect prompt injections, and the agent never proposed the injected action. I wrote that small set myself, so it says little about a determined attacker. The failures came from routine requests.', ''),
  ],
  next=('''<p>
      The weak spot is now the person. My reviewer was scripted and already knew the right answer, which a real one would not. Next I would test a rushed reviewer, and have the agent ask one question before it files anything.
    </p>''',
'''<p>
      The open question is the reviewer. Mine was scripted with the expected answer, so these runs are a best case. Next I would run the error-prone reviewers already in the test harness against the full design, and add a clarifying step before any dispute. The code and full measurements are ''' + repo_link('gated-support-agent') + '''.
    </p>'''),
)


# =====================================================================
# P3 · LLM insights engine
# =====================================================================
P3 = dict(slug='llm-insights-engine', repo='llm-insights-engine', title='LLM Insights Engine',
  h1='Does the LLM Actually Make the Model Better?',
  subtitle=H('An AI reads patient reviews and does an analyst\'s grunt work. Then a plain model decides which of that work was worth having.',
             'An LLM as feature engineer on patient drug reviews: extraction, proposed features and topic naming, each judged by what it adds to the same XGBoost model.'),
  desc='Case study: an LLM extracts details from patient drug reviews, proposes new features and names topics, and a step-by-step model comparison shows which of that work actually helps.',
  tags=['Python', 'XGBoost', 'scikit-learn', 'SHAP', 'Embeddings', 'Pydantic', 'Claude'],
  why=('''<p>
      At Ask2AI, a lot of my work was finding out which marketing channels really brought in customers and which just took the credit. Once you have seen how often something looks useful and isn't, you start asking the question everywhere.
    </p>
    <p>
      LLMs were next on my list. Everyone is adding one to their data work, and it always looks impressive. <strong>I wanted to know what the AI adds that I could not get with something cheaper.</strong>
    </p>''',
'''<p>
      At Ask2AI I used causal methods to separate marketing channels that brought in customers from ones that only took credit. The same doubt applies to LLM features. An extracted sentiment field will look predictive, but so does a bag of words.
    </p>
    <p>
      The useful question is what the LLM adds <strong>on the margin</strong>, over text features that cost almost nothing. So I let it do the feature engineering and made it compete.
    </p>'''),
  picture=flow([
      ('Data', 'Patient reviews', 'Drugs.com, 2008 to 2017', ''),
      ('Baseline', 'Cheap text features', 'Word counts, then meaning', ''),
      ('Claude', 'Adds its own work', 'Details, new features, topics', ''),
      ('XGBoost', 'Keeps or rejects it', 'Same model, one piece at a time', 'focal')], 'How the AI\'s work is tested'),
  steps=[
    ('step-data', 'Start with messy, honest text',
     'I took 5,000 public drug reviews from Drugs.com, written between 2008 and 2017, and ran the full pipeline on 2,000 of them. Each has the text, the drug, the condition and a rating from 1 to 10. The model\'s job is to spot the unhappy ones, rated 4 or below.',
     'A fixed 5,000-row sample of the UCI Drug Review dataset, with 2,000 used in the full run. The target is <code>rating ≤ 4</code>. I dropped <code>usefulCount</code> because those votes pile up after posting and follow the rating, so they would leak the answer.'),
    ('step-classic', 'Give the cheap tools a fair chance',
     'Before the AI gets a turn, the model sees the basic columns, then counts of words and phrases, then a compact summary of each review\'s meaning. Together they cost almost nothing, and they set the bar. Beating a weak baseline would prove very little.',
     'Rung one is tabular. Rung two adds TF-IDF, up to 3,000 words and word pairs. Rung three adds 384-dimension sentence embeddings, reduced to 64 with PCA. Everything is fit on training data only. Embeddings matter here, because beating bag-of-words alone would be too easy.'),
    ('step-llm', 'Let the AI do the analyst\'s work',
     'Claude reads the reviews 20 at a time and fills in five things for each: the tone, whether the drug worked, the side effects, how bad they were, and whether the patient stopped. It also suggests up to eight new things to measure, and names the 12 topics people write about.',
     'Extraction runs in batches of 20, returning five typed fields matched back by review id. One profiling call proposes up to eight pandas feature functions, which run AST-filtered with a 10-second timeout. K-means finds 12 topics, and the LLM names them from their most central reviews.'),
    ('step-ladder', 'Add one piece at a time',
     'The same model is trained five times, each with one more set of inputs, and nothing else changes. If a step does not help, it shows. Then I ran it all again on just the first 25 words of each review, because a full review often gives its own rating away.',
     'Five nested rungs with the same XGBoost (300 trees, depth 4, learning rate 0.05), the same 5 folds and the same 80/20 split, compared with a paired bootstrap. The ladder is repeated on the first 25 words, with fields extracted from the short text too, because a full review often states its own verdict.'),
  ],
  stack=[
    ('XGBoost', 'A dependable model for tables. It is the judge here, so I wanted something boring and well understood.',
     'Handles sparse text, dense vectors and categories together, so every rung can use the same model.'),
    ('Claude', 'Reads, suggests and names. I ran it through Claude Code, so there was no paid API.',
     'Haiku for the 140 extraction batches, Sonnet for feature ideas and topic names. All 154 answers are recorded for replay.'),
    ('Pydantic', 'Every review comes back as the same form, so a skipped or broken answer is caught.',
     'Batched output is validated against a schema. Batching saves calls but risks skipped rows, so ids are checked.'),
    ('Embeddings', 'Turn each review into numbers that capture its meaning. Used for the baseline and for finding topics.',
     'A small local model, used for the third rung and for clustering.'),
    ('SHAP', 'Shows which inputs the final model really leans on.',
     'Attribution on the final rung. It is what showed how heavily the model relies on extracted sentiment.'),
    ('A sandbox', 'The AI writes code for its own feature ideas. I was not going to run that unchecked.',
     'AST filtering, stripped builtins and a 10-second timeout. It stops accidents, not an attacker.'),
  ],
  lessons=[
    ('The AI was a better reader than inventor',
     'The details it pulled out of each review helped, even on top of the cheap features, and even with only the opening words to go on. The new features it dreamed up sounded clever and made no real difference. They are the first thing I would cut.',
     'Extracted fields added lift over TF-IDF plus embeddings on both the full and the short text. Proposed features added nothing I could detect. A few looked good in cross-validation, then did nothing on held-out data, which is selection bias doing its usual work.',
     '    <figure class="sketch versus">\n      ' + flow([
        ('Claude as reader', 'Pulls out details', 'Side effects, severity, tone', ''),
        ('Verdict', 'Worth having', 'Helped the model', 'focal')], 'Extracted details helped') + '\n      <p class="versus-gap"></p>\n      ' + flow([
        ('Claude as inventor', 'Dreams up features', 'Up to eight ideas, as code', ''),
        ('Verdict', 'Cut', 'Made no real difference', '')], 'Invented features did not help') + '\n    </figure>\n'),
    ('People and star ratings disagree',
     'The model\'s most confident mistakes were the interesting ones. Some reviews sound miserable and still give a middling score. Others say the drug worked and rate it badly anyway. The star is not the same thing as the story.',
     'Confident false positives were negative reviews rated just above the cut-off. Confident false negatives described a benefit, then a drawback. Some of the remaining error sits in the label, not the features.', ''),
    ('I had to stop the AI making up numbers',
     'The pipeline ends with a short report written by the AI, with blanks where the figures go. Code fills them in from the real results and removes any digit the AI typed itself. It handles the words, and I handle the numbers.',
     'The report uses <code>{{placeholder}}</code> keys filled from <code>metrics.json</code>, and digits the model types are replaced with <code>[?]</code>. It is not airtight, since a quantity spelled out in words would still get through.', ''),
  ],
  next=('''<p>
      Next I would have people label a small set of reviews, because so far one AI is checking another. Then I would train on older reviews and test on newer ones, which is closer to real use.
    </p>''',
'''<p>
      Next: replace the reference labels with human ones, since agreement between two Claude models is not accuracy, and switch the random split for a temporal one. The code and full measurements are ''' + repo_link('llm-insights-engine') + '''.
    </p>'''),
)


for p in (P1, P2, P3):
    build(p)


def stamp():
    """Tag every css/js link on every page with a hash of the file (main.css?v=1a2b3c4d), so a browser never
    pairs a new page with an old saved stylesheet. Run after any css or js edit: python3 diagrams/pages.py"""
    def link(m):
        digest = hashlib.sha256(open(os.path.join(DOCS, m[2]), 'rb').read()).hexdigest()[:8]
        return f'{m[1]}{m[2]}?v={digest}"'
    for f in glob.glob(os.path.join(DOCS, '*.html')):
        old = open(f).read()
        new = re.sub(r'((?:href|src)="/?)((?:styles|scripts)/[\w-]+\.(?:css|js))(?:\?v=\w+)?"', link, old)
        if new != old:
            open(f, 'w').write(new)


stamp()
print('built', [p['slug'] for p in (P1, P2, P3)])
