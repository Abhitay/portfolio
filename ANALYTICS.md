# Analytics (GA4: G-6V9RNG3QS4)

All tracking lives in `docs/scripts/ga.js`, loaded in each page's `<head>`. The reading-mode event is the one exception: it is sent from `docs/scripts/view-toggle.js`.

## One-time setup in the GA4 dashboard

1. **Register custom dimensions.** Go to Admin > Data display > Custom definitions > Create custom dimension, choose scope **Event**, and create these seven:

   | Dimension name | Event parameter |
   |---|---|
   | Contact method | `method` |
   | Link location | `location` |
   | Section | `section_name` |
   | Case study | `case_study` |
   | Reading mode | `mode` |
   | Mode source | `source` |
   | Human signal | `signal` |

   `link_text`, `link_url` and `percent_scrolled` already map to GA's built-in dimensions, so they need no setup. Dimensions only collect data from the day you create them.

2. **Mark key events.** Go to Admin > Data display > Events and toggle **Mark as key event** on `contact_click` and `case_study_open`. Each event only appears in that list after it has fired at least once.

3. **Keep Enhanced Measurement on.** Go to Admin > Data streams > your stream. Leave page views, scrolls and outbound clicks enabled.

4. **Exclude yourself.** On each browser and device you use, open `https://abhitay.me/?ga=off` once. To be counted again, use `?ga=on`.

5. **Set up the bot filter and the Humans segment.** See the next section.

## Bots versus people

GA4 silently drops crawlers on the industry bot list (Googlebot and the like) and gives you no report of them. What still gets through is anything that runs JavaScript like a browser: headless browsers, uptime and audit tools, and the security scanners that open every link in an email before a person does. That last group matters here, because resume and cover-letter links get scanned. Link previews (LinkedIn, Slack) and bots that never run JavaScript do not reach GA at all.

`ga.js` separates the two in two ways.

**1. Suspected bots are labelled.** When the browser says it is automated (`navigator.webdriver`), names itself as a bot, headless browser or audit tool, or reports no languages, every event it sends carries `traffic_type = bot`. To act on the label:

- Go to Admin > Data collection and modification > Data filters > Create filter > **Internal traffic**.
- Name it `Bots`, set the `traffic_type` value to `bot`, and save it in the **Testing** state.
- In Testing, nothing is removed. Reports and explorations gain a dimension called **Test data filter name**, so you can see how much traffic the filter would cut. Give it a week or two.
- When the numbers look right, switch the filter to **Active**. From then on bot-labelled traffic is excluded for good. An active filter cannot bring data back, which is why Testing comes first.

**2. People send `human_signal`.** The first real mouse move, tap, key press or wheel turn on a page fires one `human_signal` event, with `signal` (which input) and `ms_since_load`. Scripted events do not count, and scrolling is left out because a script can scroll a page. A session that contains `human_signal` had a person behind it. To use it:

- Go to Explore > any exploration > Segments > **+** > Session segment.
- Add the condition: sessions where event name **exactly matches** `human_signal`. Name it `Humans` and save.
- Apply `Humans` to explorations, or add it as a comparison at the top of any standard report (Add comparison > Segment).

Reading the two together:

| Session has | It was |
|---|---|
| `human_signal` | A person. |
| `traffic_type = bot` | An automated browser that admitted it. |
| Neither | Unknown: a scanner that hides itself, or a person who left within a second or two without moving. |

An automated browser that simulates mouse movement can send `human_signal` too, which is why the label exists alongside it: once the `Bots` filter is Active those sessions are gone, and until then read the `Humans` segment with *Test data filter name* as a breakdown.

The third row is the honest limit. For resume links, compare `Humans` sessions against all sessions with `utm_source = resume`: the gap is roughly what scanners add. A quick cross-check that needs no setup is the **Engaged sessions** metric, since bots rarely stay 10 seconds.

## Events

| Event | Fires when | Parameters |
|---|---|---|
| `human_signal` | First real input on a page (mouse, touch, key or wheel) | `signal`, `ms_since_load` |
| `contact_click` | Email, phone, LinkedIn, GitHub or Scholar profile link clicked. A link to a project's GitHub repo counts as GitHub | `method`, `location` (hero / contact / nav / body / case_study), `case_study` |
| `case_study_open` | Project title or row clicked on the homepage | `case_study` |
| `section_view` | Homepage section scrolls into view (once per visit) | `section_name` (experience / projects / publications / education / contact) |
| `read_progress` | Case-study page read to 25 / 50 / 75 / 100% | `case_study`, `percent_scrolled` |
| `paper_click` | Research paper title clicked | `link_text` (paper title), `link_url` |
| `press_click` | ThePrint or YouTube link clicked in Awards | `link_text`, `link_url` |
| `certification_click` | Certificate verify link clicked | `link_text` (issuer: cert), `link_url` |
| `early_experience_toggle` | "Show earlier roles" toggled | `expanded` |
| `view_mode` | Reading mode chosen on a case study (popup choice, popup dismissed, or the toggle at the top of the page). Fired by `docs/scripts/view-toggle.js` | `mode` (plain / tech), `source` (popup / popup_dismissed / toggle), `case_study` |

The resume PDF and its `resume_open` event were removed from the site in December 2026. Time spent on each case study needs no custom event. In GA, see Reports > Engagement > Pages and screens > Average engagement time.

## Where to look

- **Which contact channel works:** Reports > Engagement > Events > `contact_click`, then add the *Contact method* dimension. Or use Explore > Free form with Event name = `contact_click` and breakdown by Contact method. The hero links report as location `hero`.
- **Where visitors drop off:** Explore > Free form with Event name = `section_view` and breakdown by Section. Fewer views on later sections means more drop-off.
- **Which case study holds attention:** Explore > Free form with Event name = `read_progress`, rows = Case study, columns = Percent scrolled.
- **Where visitors came from:** Reports > Acquisition > Traffic acquisition, then switch the dimension to *Session source / medium* or *Session manual ad content*.

## UTM-tagged links

Use these anywhere you share the site, so GA can tell the sources apart. Each set has the homepage and every case study.

`utm_content` names the exact link, so a click on a project link in your resume is recorded separately from a click on abhitay.me.

### Resume PDF (`utm_source=resume&utm_medium=pdf`)

| Where in the resume | Link |
|---|---|
| abhitay.me (header) | `https://abhitay.me/?utm_source=resume&utm_medium=pdf&utm_content=homepage` |
| Benefits RAG Copilot | `https://abhitay.me/benefits-rag-copilot.html?utm_source=resume&utm_medium=pdf&utm_content=benefits_copilot` |
| Gated Support Agent | `https://abhitay.me/gated-support-agent.html?utm_source=resume&utm_medium=pdf&utm_content=gated_agent` |
| LLM Insights Engine | `https://abhitay.me/llm-insights-engine.html?utm_source=resume&utm_medium=pdf&utm_content=insights_engine` |

The four retired project URLs (and `graph-rag-hybrid-retrieval.html`) are redirect stubs that carry the query string to the new pages, so links in resumes already sent still record their old `utm_content`.

### Cover letter PDF (`utm_source=cover_letter&utm_medium=pdf`)

Set `utm_campaign` to the company the letter is for:

`https://abhitay.me/?utm_source=cover_letter&utm_medium=pdf&utm_content=homepage&utm_campaign=COMPANY`

Example: `https://abhitay.me/?utm_source=cover_letter&utm_medium=pdf&utm_content=homepage&utm_campaign=stripe`

### LinkedIn (`utm_source=linkedin&utm_medium=social`)

| Where | Link |
|---|---|
| Profile website / Featured | `https://abhitay.me/?utm_source=linkedin&utm_medium=social&utm_content=profile` |
| A post about a project | `https://abhitay.me/benefits-rag-copilot.html?utm_source=linkedin&utm_medium=social&utm_content=post` (swap in the page) |

### GitHub (`utm_source=github&utm_medium=referral`)

| Where | Link |
|---|---|
| Profile README / website field | `https://abhitay.me/?utm_source=github&utm_medium=referral&utm_content=profile` |

### Job applications (`utm_source=application&utm_medium=job_board`)

For an application's "portfolio / website" field. Set `utm_campaign` to the company to see which applications led to a visit:

`https://abhitay.me/?utm_source=application&utm_medium=job_board&utm_campaign=COMPANY`

Example: `https://abhitay.me/?utm_source=application&utm_medium=job_board&utm_campaign=stripe`

Notes:
- Use lowercase values with underscores. GA treats `Resume` and `resume` as two different sources.
- Don't tag links that point from one page of your own site to another. Doing so starts a new session and wipes out the original source.
