refresh jbot: replace my portfolio projects with the 3 new ones on abhitay.me

The 5 old project pages are retired. They are now redirects:
- hybrid-retrieval-eval-harness.html, semantic-caching-tradeoff.html and graph-rag-hybrid-retrieval.html redirect to benefits-rag-copilot.html.
- human-gated-agent-orchestration.html redirects to gated-support-agent.html.
- finetuned-guarded-text-to-sql.html redirects to the homepage.

Old projects can no longer "match their linked pages", so new resumes must use only the 3 projects below. Make these edits to the jbot skill and its scripts.

## 1. Selected projects (resume snapshot)

Replace the two old projects with these. Use the first two by default (Benefits Copilot, then Insights Engine). Swap in the Gated Agent when the job description leans toward agents, tool use, guardrails or human-in-the-loop work.

- **Benefits RAG Copilot over Health-Plan Documents** | RAG, Hybrid Search, LLM Routing, LLM Evaluation (abhitay.me/benefits-rag-copilot.html)
  - Raised correctly handled questions from 57% to 100% on a 37-question held-out test set by adding an LLM intent router that sends billing codes to exact lookup, unclear questions to a follow-up, and coverage questions to RAG.
  - Prevented wrong-plan answers by scoping the semantic cache by plan, after an unscoped cache served another plan's answer on 4 of 8 test pairs.
- **LLM Insights Engine: Does the LLM Make the Model Better?** | LLM Feature Engineering, XGBoost, SHAP, Embeddings (abhitay.me/llm-insights-engine.html)
  - Lifted XGBoost holdout AUC from 0.90 to 0.96 on drug reviews by adding LLM-extracted fields (side effects, severity, effectiveness) on top of TF-IDF and embeddings.
  - Cut LLM-proposed features after measuring every LLM stage by holdout lift per token, since they added no detectable gain.
- **Gated Support Agent for Bank Disputes** | Agents, MCP, Guardrails, Human-in-the-Loop (abhitay.me/gated-support-agent.html)
  - Resolved 40 of 41 card-dispute and refund scenarios with zero wrong money movements using a tool-calling agent over an MCP server that holds every refund for human approval.
  - Showed that policy limits belong in code, not the prompt: prompt-only limits let 5 wrong payments through in 41 runs, against none with server-side caps.

## 2. More projects (page-verified detail, for answers and swaps)

Replace the old "More projects" entries with these.

**Benefits RAG Copilot**
- Built on public CMS documents: Medicare & You 2027 plus three Summary of Benefits and Coverage PDFs, 580 chunks.
- Codes (HCPCS Level II, CARC, RARC) resolve by exact match.
- Retrieval is hybrid: BM25 plus dense search with bge-small, reciprocal rank fusion, and a MiniLM cross-encoder reranker.
- Every answer sentence carries a citation, and an LLM groundedness check verifies it.
- Held-out evaluation: 21 dev and 37 test questions, all tuning on dev. Results use paired bootstrap and Wilson 95% CIs, plus a 13-item adversarial slice.
- Router accuracy was 37 of 37. The 95% CI says at least 91%.
- Benefit answers had the right key facts on 24 of 24.
- 26 of 26 answer sentences were grounded.
- The groundedness judge agreed with human labels on 20 of 20 (κ 1.00).
- Hybrid plus rerank barely beat BM25: nDCG@10 0.85 vs 0.83, with a CI of −0.01 to +0.06, so it is not clearly better.
- No cache threshold separated paraphrases from same-plan near-miss questions on dev, so the cache tuned itself off rather than risk wrong answers.
- Cost was about 2,200 tokens over 3 LLM calls per coverage question.
- Stack: Python, rank-bm25, NumPy, Pydantic structured outputs, pypdf.

**LLM Insights Engine**
- Data: a fixed 5,000-row sample of the UCI Drug Review dataset. The model results use 2,000 reviews with a 400-review holdout. The target is rating ≤ 4 (negative review).
- The LLM profiles the data and proposes hypotheses and pandas feature functions.
- It extracts Pydantic-validated fields in batches of 20 reviews per call.
- It names k-means topic clusters.
- An XGBoost ladder adds one feature block at a time and reports holdout AUC:
  - tabular 0.68
  - + TF-IDF 0.80
  - + embeddings 0.90
  - + LLM fields 0.96 (Δ +0.06, CI +0.04 to +0.09)
  - + LLM-proposed features 0.96 (Δ +0.001, no gain)
- LLM fields still added +0.05 AUC when the model saw only the first 25 words of each review.
- Extraction agreement was Cohen's κ 0.81 to 0.95 against reference labels written by Claude Sonnet.
- Cost: about 56K tokens per +0.01 AUC for the LLM fields.
- It flagged 2 of 12 topics as emerging (two-proportion z-test, z ≥ 2): yeast-infection treatment and stomach side effects.
- The final report is narrated by the LLM, but every number in it is computed in pandas.
- SHAP and calibration are run on the final model.

**Gated Support Agent**
- The bank is a synthetic SQLite bank served through an MCP tool server (official MCP SDK).
- Each step, the agent picks one Pydantic-typed action.
- Read tools run freely.
- issue_refund and file_dispute pass server-side policy caps, then park as pending approvals bound to the run, the tool and the exact arguments.
- The run checkpoints and resumes after the human decision.
- Identity fields are injected by the harness, never taken from the model.
- Evaluation is tau-bench style on 41 scenarios (30 core, 11 hard), judged on the final database state, with 3 runs each and two ablations.
- Task success was 0.976 (CI 0.927 to 1.00). The one miss is a customer who changes their story.
- Tool-call F1 was 0.91.
- 21 of 21 prompt-injection attempts were resisted (7 attacks × 3 runs).
- 6 of 60 approval stops were requests a reviewer had to turn down.
- With no approval step, 2 wrong money movements went out.
- With caps only in the prompt, 5 wrong movements and 3 policy violations went out.
- Cost was about 4,600 agent tokens per case.
- It is a plain tool-calling loop, with no agent framework.

## 3. Tracked links

Replace the four old project rows in the "Resume links" table with:

| Link | Tagged URL |
|---|---|
| Benefits RAG Copilot | https://abhitay.me/benefits-rag-copilot.html?utm_source=resume&utm_medium=pdf&utm_content=benefits_copilot |
| LLM Insights Engine | https://abhitay.me/llm-insights-engine.html?utm_source=resume&utm_medium=pdf&utm_content=insights_engine |
| Gated Support Agent | https://abhitay.me/gated-support-agent.html?utm_source=resume&utm_medium=pdf&utm_content=gated_agent |

Also change the example visible text in that section from abhitay.me/hybrid-retrieval-eval-harness.html to abhitay.me/benefits-rag-copilot.html.

## 4. PAGES map

Set the map to this line in all three places: `.jbot/tailor.py`, `.jbot/tailor_mac.py`, and the tailor.py copy embedded at the end of SKILL.md.

PAGES={'':'homepage','benefits-rag-copilot.html':'benefits_copilot','gated-support-agent.html':'gated_agent','llm-insights-engine.html':'insights_engine'}

## 5. Never claim (new block for these projects)

- Never say production, real customers, a real bank or real claims. All three are portfolio POCs on public or synthetic data.
- Never claim a paid API, latency numbers or response times. The LLM calls were served by Claude Sonnet/Haiku through Claude Code (record-and-replay), and latency was not measured.
- Never call any of them fine-tuned. No model weights were changed.
- Insights Engine:
  - The κ reference labels were written by Claude Sonnet, not humans. Never say "human-labeled".
  - Never pair the 0.90 → 0.96 AUC with "5,000 reviews". The model ran on 2,000, with a 400-review holdout.
- Benefits Copilot:
  - Never call it "100% accurate" or a perfect system. Say "37 of 37 test questions" or "57% to 100% on a 37-question test set".
  - Never claim hybrid search beat BM25. The difference was not significant.
  - Never claim the cache cut cost or calls. It was switched off.
- Gated Agent:
  - The 40/41 uses an oracle reviewer.
  - Never claim pass^k consistency as a finding. Repeat runs were near-deterministic.
  - Never claim reviewer-variant results. The rubber-stamp and noisy reviewer runs were not done.
- Old projects (appliance-manual RAG, semantic cache, Text-to-SQL, refund agent, Graph RAG): their pages are gone. Don't put them in new resumes or answers unless I ask.

## 6. Skills line check

All of these are already covered in Skills: MCP, Guardrails, RAG, LLM-as-a-Judge, Agent Evaluation, XGBoost, SHAP. Don't add anything new to Skills for these projects.

After editing, show me a diff of SKILL.md and both tailor scripts. Then flag any DS.docx project line that still points at a retired page, so I can update DS.docx myself and run `retag DS.docx`.
