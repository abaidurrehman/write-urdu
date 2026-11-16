# English-to-Urdu typing CTR — November 2026 follow-up investigation

**Date:** 2026-11-16
**Question:** why does the query `english to urdu typing` show about 245,000 impressions and 279 clicks (0.1% CTR, average position 6.6) in Search Console for roughly 15 August – 15 November 2026, and what would raise clicks?
**Scope:** read-only. No source files, metadata, database records or deployments were changed.
**Builds on:** [`../english-urdu-ctr-2026-10/`](../english-urdu-ctr-2026-10/README.md) (2026-10-17). That study already answered most of this brief. This document verifies its conclusions against one more month of data and a fresh set of Pakistani SERP captures, records what changed, and narrows the recommendation.

Labels: **Observed** = read from an export, a live page or a live SERP capture. **Derived** = arithmetic on observed rows. **Hypothesis** = interpretation that still needs validation.

---

## 0. What was and was not accessible

| Source | Access | Notes |
|---|---|---|
| Search Console UI exports | Yes (owner's exports) | **Head-term export for the brief's exact window, dated 2026-11-16 (15 Aug – 14 Nov), with Pages, Devices, Countries and Dates cuts.** Also: three-month site export dated 2026-11-09, 28-day site export dated 2026-11-14, and the head-term export dated 2026-10-17 (16 Jul – 14 Oct). Copies in [`evidence/gsc/`](evidence/gsc/). |
| Search Console API | **No** | No credentials in the repository. Page × country and page × device cross-cuts still do not exist; the UI exports give each dimension separately. |
| Position-bucket distribution | **Not derivable** | UI exports give one average position per row, never per-impression positions. Buckets 1–3 / 4–5 / 6–10 cannot be computed from exports. The API returns the same aggregate. The closest substitute is the site-wide position–CTR curve built in October ([`position-ctr-curve.txt`](../english-urdu-ctr-2026-10/evidence/data/position-ctr-curve.txt)). |
| GA4 | **No** | Not connected. The site's own Product Pulse funnel was used in October; it was not re-queried here. |
| Repository and live site | Yes | `seo.config.js`, `js/seo.js`, static heads, live HTML, live redirects, live render of `/` on Pixel 7 and 1366×900. |
| Live Google SERPs | Yes, simulated | Headed Chrome, `gl=pk&hl=en&pws=0`, Google `uule` for Lahore and Karachi, Pixel 7 and desktop viewports, European network. Google's footer confirmed "Pakistan · Lahore". These are simulated-Pakistan results, not a Pakistani user's view. Captures in [`evidence/serp/`](evidence/serp/). |
| The screenshot in the brief | Yes | Values: 279 clicks, 245k impressions, 0.1% CTR, position 6.6, 3 months, daily chart 15 Aug – ~15 Nov. Tooltip for Sat 17 Oct: 6 clicks, 1,936 impressions, 0.3%, position 6.8. |

### Exact query or "queries containing"?

**Confirmed exact.** The 2026-11-16 export of the screenshot's own view has `Filters.csv` = `Query, english to urdu typing` and a one-row `Queries.csv`: `english to urdu typing, 279 clicks, 245,442 impressions, 0.11%, position 6.57`. A "contains" filter would have returned every matching query as its own row. The screenshot totals (279, 245k, 0.1%, 6.6) match to the unit. Either way the distinction barely matters here: in the latest 28 days every other query containing the phrase (`english to urdu typing keyboard` 491, `… copy paste` 477, `english into urdu typing` 316, `… translation keyboard` 249) adds about 1.5% to the head term's impressions. **Verify the filter in the UI, but it does not change the diagnosis.** (Observed/Derived)

---

## A. Executive diagnosis

**Why 245k impressions but only 279 clicks?** Because Write Urdu's listing is, on the real results page, the seventh or eighth web result on a page whose first three to four mobile screens are owned by an incumbent with a stronger snippet, Google Translate-type results, a Play Store app pack with 20k–121k ratings, an AI Overview that answers the question in place and cites competitors, a video pack and "People also search for". About 97% of these impressions are mobile and about 80% are in Pakistan. The 0.1% is a real number, and it is not explained by position 6.6 in the way that figure suggests: on the same site, other queries at position 6–7 convert at about 2%. (Observed, high confidence)

What changed since October, in one line each:

- Head-term CTR rose from 0.086% (15 Aug – 4 Oct) to 0.161% (5 Oct – 14 Nov), with position 6.93 → 6.05. **Most of the gain came from one five-day burst** (19–23 Oct: 47 clicks at position 4.9, 0.35% CTR). Without it, 24 Oct – 14 Nov ran at 0.127%, and the last ten days at 0.094% and position 6.35. The improvement is real but small and partly faded. (Observed, 2026-11-16 export; corrects the earlier draft of this report, which read the 28-day 0.18% as a doubling.)
- The `www` host is now a one-hop 301 to the apex, verified live today. In the 28-day window `www` has 19 impressions. (Observed) October's P0.2 is done.
- The Roman page, which took 23% of head-term impressions in July–October, has fallen to 13.5k impressions across **all** queries in 28 days at 1.13% CTR, after its 5 October retitle. (Observed)
- `/urdu-editor` did not appear for the head term in any of today's four captures. Google showed the homepage every time it showed Write Urdu. (Observed, four samples)
- The homepage meta description **has not been changed** since October (no worked example). The October recommendation E2 is still unshipped. (Observed: live HTML and `seo.config.js:21`)
- A new competitor page, Gate2Home `/tools/english-to-urdu-typing`, titled "English to Urdu Typing | Type in Urdu with English Letters" with a "salam becomes سلام" example, now ranks above Write Urdu and is one of the two sites the AI Overview cites. (Observed)

### Root causes, ranked

| # | Cause | Evidence | Impact | Confidence | What to do |
|---|---|---|---|---|---|
| 1 | **SERP is structurally crowded and two-intent.** AI Overview, Translate.com, two or three Play Store keyboards with ratings, video pack and Facebook occupy the top. Write Urdu's organic slot was #7 (Lahore mobile, 3,225px down a 839px screen ≈ 3.8 screens), #8 of 9 (desktop, 1,730px ≈ 2 screens), and not in the top 7 captured (Karachi mobile). | [`evidence/serp/`](evidence/serp/) today; seven captures on 2026-10-17 | Largest. Translation seekers and app installers cannot be won by any typing website. | High (observed twice, a month apart) | Accept the unwinnable share. Compete for the typing share with a sharper snippet and a page that earns the AI Overview citation. |
| 2 | **Our snippet is accurate but plain.** Google shows our HTML title and meta description verbatim (no rewrite). Competitors above us show Urdu script in the title (Easy Urdu Typing, EngUrdu, branah), a worked example (Easy Urdu Typing, Gate2Home) and "FREE". Our description says what to do but never shows Urdu output. | SERP captures; `seo.config.js:21`; `index.html:5-6` | Medium. Bounded, since clicks depend first on being seen. | Medium–high | Ship the additive description with the `mera khayal hai → میرا خیال ہے` example (October's E2). It is the one homepage snippet element never tested. |
| 3 | **The AI Overview reproduces the typing method and cites others.** Today's overview: "type salam to get سلام", "Press Space", "Pick suggestions", "kh for خ, gh for غ, aa for آ", cited to Easy Urdu Typing and Gate2Home, with a YouTube video and a Facebook answer. Write Urdu's homepage carries the same method but is not cited. | [`aio-desktop-english-to-urdu-typing.json`](evidence/serp/aio-desktop-english-to-urdu-typing.json) | Medium. The citation is a click slot that sits on the first screen. | Medium (citation selection is not controllable) | Make the homepage the most quotable "how it works" source: static, crawlable steps and a spelling table in the initial HTML, not JS-injected. |
| 4 | **Landing-page ownership churn** (Roman page, `www`, editor). | July–October pages cut; today's captures; 28-day Pages export | Was material; now **largely resolved** and probably explains part of the CTR doubling. | High that it has improved; medium on size | Nothing new. Keep the Roman page and the editor out of experiment windows. |
| 5 | **Mobile first screen still starts without the editor.** Live Pixel 7 render today: H1 at 103px, intro paragraph, then mode buttons; the text area begins at 875px of an 839px viewport. Desktop: 823px of 900px. | [`evidence/home/`](evidence/home/) | None on SERP CTR. Matters for keeping the clicks that changes 1–3 win, and for the engagement signals behind ranking. | High (observed) | Lift the text area into the first screen on phones (October's P2.1 / E4, partly shipped by PRs #278 and #282). |

Not a cause: page speed. No evidence links load time to SERP clicks here; Google is displaying the listing normally and the page renders its H1 and intro in the initial HTML.

---

## B. Data analysis

### B1. Head term across exports (Observed)

| Window | Export | Clicks | Impressions | CTR | Position | Clicks/day |
|---|---|---:|---:|---:|---:|---:|
| 16 Jul – 14 Oct (91 d) | 2026-10-17 | 171 | 198,351 | 0.086% | 6.96 | 1.9 |
| 8 Aug – 6 Nov (91 d) | 2026-11-09 | 262 | 231,840 | 0.11% | 6.61 | 2.9 |
| **15 Aug – 14 Nov (92 d), the brief's window** | **2026-11-16** | **279** | **245,442** | **0.114%** | **6.57** | **3.0** |
| 15 Oct – 11 Nov (28 d) | 2026-11-14 | 121 | 68,432 | 0.18% | 5.88 | 4.3 |

Inside the brief's window (Derived from the daily rows, [`headterm-Chart-3months-2026-08-15_11-14.csv`](evidence/gsc/headterm-Chart-3months-2026-08-15_11-14.csv)):

| Period | Days | Clicks | Impressions | CTR | Position | Clicks/day |
|---|---:|---:|---:|---:|---:|---:|
| 15 Aug – 4 Oct, before the Roman-page retitle (26 Sep excluded) | 50 | 110 | 128,217 | 0.086% | 6.93 | 2.2 |
| 26 Sep alone (outlier) | 1 | 11 | 18,832 | 0.058% | 7.0 | — |
| 5 Oct – 14 Nov, after the retitle | 41 | 158 | 98,393 | 0.161% | 6.05 | 3.9 |
| of which 19–23 Oct burst | 5 | 47 | 13,532 | 0.347% | 4.90 | 9.4 |
| of which 24 Oct – 14 Nov | 22 | 70 | 55,209 | 0.127% | 6.07 | 3.2 |
| of which 5–14 Nov | 10 | 24 | 25,552 | 0.094% | 6.35 | 2.4 |

Impressions stepped up on 18 August (406 → 1,477 → 2,453 a day), matching the release window recorded in WU-SEO-CTR-001A. The 15–17 August days are pre-step and too small to read. Weekly CTR in the July–October head-term export never left the 0.04–0.17% band ([`headterm-Chart-…csv`](evidence/gsc/headterm-Chart-3months-2026-07-16_10-14.csv)); the 24 September spike (37,678 impressions in one week, 0.064%) was an impressions event, not a clicks event. The October 2026 study flagged 26 September as an outlier and it should stay excluded from baselines.

### B2. Related queries, latest 28 days (Observed, [`queries-28days-…csv`](evidence/gsc/queries-28days-2026-10-15_11-11.csv))

| Query | Intent | Clicks | Impressions | CTR | Position |
|---|---|---:|---:|---:|---:|
| english to urdu typing | mixed typing/translation | 121 | 68,432 | 0.18% | 5.88 |
| urdu typing | typing | 123 | 8,741 | 1.41% | 6.07 |
| english to urdu | translation | 1 | 4,766 | 0.02% | 5.42 |
| english to urdu text | translation | 4 | 4,751 | 0.08% | 3.51 |
| urdu keyboard | keyboard | 19 | 3,725 | 0.51% | 9.71 |
| urdu typing test | practice | 163 | 3,709 | 4.39% | 5.11 |
| urdu keyboard online | keyboard | 36 | 3,017 | 1.19% | 6.70 |
| urdu typing online | typing | 98 | 2,920 | 3.36% | 5.66 |
| roman urdu to urdu | Roman conversion | 19 | 2,494 | 0.76% | 5.49 |
| online urdu typing | typing | 33 | 1,459 | 2.26% | 5.88 |
| english to urdu keyboard | typing | 13 | 654 | 1.99% | 5.37 |
| english to urdu writing | typing | 7 | 492 | 1.42% | 6.12 |
| english to urdu typing keyboard | typing | 3 | 491 | 0.61% | 5.74 |
| english to urdu typing copy paste | typing | 13 | 477 | 2.73% | 3.64 |
| type urdu | typing | 9 | 437 | 2.06% | 5.92 |
| english into urdu typing | mixed | 0 | 316 | 0% | 6.55 |
| urdu typing online free | typing | 19 | 195 | 9.74% | 4.15 |
| roman english to urdu typing | typing | 12 | 195 | 6.15% | 4.12 |

Reading: queries that unambiguously mean "type" convert at 1.4–10% at similar positions. Queries that can mean "translate" (`english to urdu`, `english to urdu text`) convert at 0.02–0.08%, worse than the head term, even at position 3.5. The head term sits between the two because it is both. (Derived)

### B3. Position distribution

Per-impression positions are not available from any export or the API. The closest honest substitute is to group **days** by their average position (Derived, 26 Sep excluded):

| Daily average position | Days | Impressions | Share | Clicks | Share | CTR |
|---|---:|---:|---:|---:|---:|---:|
| below 5 | 3 | 8,388 | 3.7% | 32 | 11.9% | 0.381% |
| 5 – 6 | 15 | 38,058 | 16.8% | 56 | 20.9% | 0.147% |
| 6 – 6.5 | 22 | 58,421 | 25.8% | 75 | 28.0% | 0.128% |
| 6.5 – 7 | 18 | 46,930 | 20.7% | 44 | 16.4% | 0.094% |
| 7 – 7.5 | 13 | 29,787 | 13.1% | 26 | 9.7% | 0.087% |
| 7.5 and worse | 20 | 45,026 | 19.9% | 35 | 13.1% | 0.078% |

Daily CTR and daily position correlate at −0.35. Two readings follow:

1. **Rank matters inside this SERP.** Days near position 4 convert about five times better than days near 8. Ranking work is worth more than the October study assumed.
2. **Rank alone does not explain the gap.** Even at 4.3 the head term converts at 0.38%, while other site queries at positions 3–5 convert at about 12%. The SERP layout remains the larger cause.

This is not a position-bucket table in the brief's sense (1–3, 4–5…). No day averaged better than 4.1, so there is no evidence about top-3 behaviour.

Older substitute: Substitute, from the October site-wide curve (all queries, 16 Jul – 14 Oct), excluding the head term, InPage and translation queries: position 1–3 ≈ 29% CTR; 3–5 ≈ 12%; 5–6 ≈ 2.8%; 6–7 ≈ 2.1%; 7–8 ≈ 1.3%; 8–10 ≈ 0.7%. At its average position the head term "should" be near 2%, which is 20× its actual CTR. The gap is the SERP layout, not the rank number. (Derived)

The API request that would give the real cut is documented in [`../english-urdu-ctr-2026-10/implementation-prompt.md`](../english-urdu-ctr-2026-10/implementation-prompt.md) (Slice 0.1); dimensions `date, page, device, country` with an exact query filter. Even that returns aggregate positions per row, so the honest version of "position buckets" is a per-day, per-country table.

### B4. Country breakdown (head term, 15 Aug – 14 Nov) (Observed, [`headterm-Countries-…csv`](evidence/gsc/headterm-Countries-3months-2026-08-15_11-14.csv))

| Country | Impressions | Share | Clicks | CTR | Position |
|---|---:|---:|---:|---:|---:|
| Pakistan | 194,571 | 79.3% | 185 | 0.10% | 6.50 |
| UAE | 15,248 | 6.2% | 23 | 0.15% | 6.76 |
| Saudi Arabia | 11,371 | 4.6% | 8 | 0.07% | 7.28 |
| India | 9,743 | 4.0% | 37 | 0.38% | 6.39 |
| UK | 3,567 | 1.5% | 7 | 0.20% | 6.12 |
| Qatar | 2,294 | 0.9% | 0 | 0% | 6.97 |
| Bahrain | 1,509 | 0.6% | 2 | 0.13% | 7.55 |
| US | 1,422 | 0.6% | 4 | 0.28% | 6.68 |
| Oman | 1,010 | 0.4% | 0 | 0% | 7.36 |
| Canada | 620 | 0.3% | 5 | 0.81% | 6.35 |
| Bangladesh | 58 | <0.1% | 0 | 0% | 8.97 |
| Denmark | 50 | <0.1% | 2 | 4.0% | 6.44 |

- **Gulf countries combined** (UAE, Saudi Arabia, Qatar, Bahrain, Oman, Kuwait): 31,565 impressions (12.9%), 33 clicks, 0.10%. They behave like Pakistan, which fits a Pakistani diaspora audience seeing a similar SERP. (Derived)
- **Pakistan plus the Gulf is 92% of impressions** at about 0.10%. Every realistic gain has to come from these markets.
- **India converts almost four times better at a similar position.** Its SERP was not captured. Bangladesh is negligible (58 impressions). There is no separate international visibility problem.

### B5. Device breakdown (head term, 15 Aug – 14 Nov) (Observed)

| Device | Impressions | Share | Clicks | CTR | Position |
|---|---:|---:|---:|---:|---:|
| Mobile | 237,379 | 96.7% | 222 | 0.09% | 6.57 |
| Desktop | 6,604 | 2.7% | 55 | 0.83% | 6.67 |
| Tablet | 1,459 | 0.6% | 2 | 0.14% | 6.62 |

Desktop CTR is 9× mobile at the same position. The July–October export showed the same 10× gap. Today's captures explain it: on desktop the AI Overview collapses to five lines and Write Urdu is two screens down; on a phone the apps pack, AI Overview and images push it almost four screens down. Site-wide, mobile and desktop CTR are nearly identical (3.09% vs 3.13% in the 28-day export), so the device gap is specific to this SERP.

### B6. Landing-page distribution (Observed)

Head term, 15 Aug – 14 Nov ([`headterm-Pages-…csv`](evidence/gsc/headterm-Pages-3months-2026-08-15_11-14.csv)). Shares overlap because one search can show two Write Urdu URLs.

| Page | Clicks | Impressions | Share | CTR | Position |
|---|---:|---:|---:|---:|---:|
| `/` | 251 | 211,059 | 86.0% | 0.12% | 6.82 |
| `/roman-urdu-transliteration` | 26 | 46,330 | 18.9% | 0.06% | 6.16 |
| `/urdu-editor` | 2 | 1,944 | 0.8% | 0.10% | 5.11 |
| `/urdu-keyboard` | 0 | 18 | — | 0% | 2.56 |
| `www` `/` | 0 | 14 | — | 0% | 4.07 |
| others (5 URLs) | 0 | 5 | — | — | — |

The Roman page's head-term impressions are almost identical across two overlapping windows: 46,253 for 16 Jul – 14 Oct and 46,330 for 15 Aug – 14 Nov. They must therefore sit inside 15 Aug – 14 Oct, with close to none after 14 October. That fits the 5 October retitle. A page × date cut would confirm it. (Derived)

Earlier window for comparison, 16 Jul – 14 Oct: `/` 147,675 (74.5%, 0.09%); Roman 46,253 (23.3%, 0.06%); `www` `/` 16,522 (8.3%); `/urdu-editor` 1,733 (0.9%).

All queries, 15 Oct – 11 Nov: `/` 180,800 impressions at 2.25%; `/roman-urdu-transliteration` 13,535 at 1.13%; `/urdu-editor` 16,110 at 7.36%; `www` `/` 19. Today's captures showed only `/` for the head term. **The ownership problem has largely resolved itself**; the homepage is the right owner and is now the one being shown. No cannibalisation action is needed; the rule is to keep it that way (no new "english to urdu typing" pages, no retitling the Roman page back).

### B7. Trend and seasonality

Daily head-term clicks ran 0–6 a day through the quarter (tooltip 17 Oct: 6 clicks, 1,936 impressions). Any experiment read must use 28-day sums, not days. Site-wide impressions per day rose from about 5,800 (8 Aug) to 12,000–15,000 (November), driven by the InPage converter and the homepage, so site CTR trends are mix effects (October finding 5 still holds).

---

## C. Competitor intelligence (today's SERP, Lahore mobile unless noted) (Observed)

Capture: 2026-11-16, headed Chrome, Pixel 7 emulation, `gl=pk&hl=en&pws=0&uule=Lahore`. No ads on any capture. Screenshots: [mobile Lahore full page](evidence/serp/mobileLahore-english-to-urdu-typing-full.png), [desktop Lahore](evidence/serp/desktopLahore-english-to-urdu-typing-full.png), [Karachi](evidence/serp/mobileKarachi-english-to-urdu-typing-full.png).

Page order on the Lahore phone: Easy Urdu Typing → Translate.com → "People also search for" (6 chips, two of them "Google translate") → Apps pack (English Urdu keyboard 4.3★ 5K; Easy Urdu Keyboard 4.3★ 121K; Urdu Keyboard 4.3★ 20K) → AI Overview → Lexilogos → EngUrdu (Karachi) / Gate2Home → Facebook answer → Images → branah → People also ask → Write Urdu at #7.

| Factor | Write Urdu | Easy Urdu Typing | Gate2Home | EngUrdu |
|---|---|---|---|---|
| Title shown | English to Urdu Typing Online \| WriteUrdu | FREE Urdu Typing \| English to Urdu Translation ← اردو میں ٹائپ کریں | English to Urdu Typing \| Type in Urdu with English Letters | English to Urdu Typing \| اردو ٹائپنگ |
| Description shown | English to Urdu typing online. Type Urdu words using English letters, press Space to get Urdu script, then copy, edit or download your text for free. | 30-Jul-2026 — اردو میں ٹائپ کریں - FREE Urdu typing and translation software. Use our ONLINE tool to type in Urdu using English alphabets. | Type Urdu with English letters. Write words the way they sound (salam becomes سلام), pick the right spelling, and copy your Urdu text anywhere. | This English to Urdu typing tool makes it easy to type in Urdu online without having to download any Urdu font, learn Urdu alphabet, or memorise a complex … |
| URL | write-urdu.com/ | easyurdutyping.com/ | gate2home.com/tools/english-to-urdu-typing | engurdu.com/english-to-urdu-typing/ |
| Rank today | #7 mobile Lahore, #8 desktop, not in top 7 Karachi | #1 in all four captures | #4–7 | #4 Karachi |
| Urdu script in title | no | yes | no | yes |
| Worked example in snippet | no | no (has one on page) | yes | no |
| "Free" in snippet | "for free" at the end | "FREE" twice, capitalised | no | no |
| Date shown | no | yes (30-Jul-2026) | no | no |
| AI Overview citation | no | yes | yes | no |
| Free / no sign-up / instant on Space / copy | yes / yes / yes / yes (verified on live page) | yes / yes / yes / yes (Oct typing test) | not re-tested in this pass | yes / yes / yes / yes (Oct typing test) |
| Extras | Word, PDF, PNG export; cards; voice; AI writing help | downloadable PC software; translation button | — | translation dictionary site |

Easy Urdu Typing also ranks a sibling domain (easynepalityping.com) for `english to urdu typing online`, and that listing's snippet opens with an example sentence.

### Why people click the others, in order of evidence

1. **They are seen first.** Rank #1 and the AI Overview sit on the first screen; we sit on screen four. (Observed)
2. **Their listings show Urdu output or Urdu script.** Gate2Home's example and the Urdu-script titles are instant relevance cues for a Pakistani reader. Ours shows only Latin text. (Observed)
3. **"Translation" wording catches the second intent.** Easy Urdu Typing's title promises translation too. Write Urdu should not copy it (the product does not translate), but an example of output pre-qualifies the typing reader honestly. (Observed + judgement)
4. **Brand signals.** Easy Urdu Typing exposes a date and a founder entity; Play Store rows show ratings. We show favicon and site name only, no sitelinks. (Observed)

SERP features and their effect: AI Overview present in 4/4 captures (was 6/7 in October); apps pack 3/4; video pack 4/4; People also ask 2/4; images 1/4; no ads, no translate widget, no featured snippet. These push the first organic result to 220–430px on mobile and the first non-incumbent typing tool below 1,700px. That is an observed layout, not an assumption.

---

## D. Current versus recommended snippet

**Current (served verbatim by Google):**
Title: `English to Urdu Typing Online | WriteUrdu` (`seo.config.js:21`, `searchTitle`)
Description: `English to Urdu typing online. Type Urdu words using English letters, press Space to get Urdu script, then copy, edit or download your text for free.` (`searchDescription`)

Verified product facts the copy may use: free; no account needed (the live lede says so); conversion happens on Space; copy, edit, download; Word/PDF/PNG export on the homepage command bar; `mera khayal hai → میرا خیال ہے` is reproduced by the live engine (it is the lede's own example).

| # | Positioning | Title (chars) | Description | Why it could beat the current snippet | Risk |
|---|---|---|---|---|---|
| 1 | Keyword-direct | `English to Urdu Typing Online – Type Urdu with English Letters \| WriteUrdu` (73) | `Type Urdu with English letters: mera khayal hai → میرا خیال ہے. Press Space after each word to get Urdu script. Free, no account needed. Copy, edit or download as Word or PDF.` | Matches the job in the title (as Gate2Home does) and shows Urdu output in the description | Title may truncate on mobile after "Letters"; a title change is a ranking input |
| 2 | Urdu-script cue | `English to Urdu Typing Online \| اردو ٹائپنگ – WriteUrdu` (52) | same as 1 | Urdu script is the cue every top competitor shows and we do not; short enough never to truncate | Mixed-script rendering; October's two-day Urdu-script title test was too short to read |
| 3 | Worked example in title | `English to Urdu Typing: mera khayal hai → میرا خیال ہے \| WriteUrdu` (62) | `Type Urdu using English letters and press Space to get Urdu script. Free online tool, no account needed. Copy your text or download it as Word or PDF.` | The example is the strongest proof we have and it is the one the AI Overview quotes | Arrow may be stripped; title loses "Online"; unusual title shape |
| 4 | Free, no account | `Free English to Urdu Typing Online – No Account Needed \| WriteUrdu` (64) | `Type Urdu words with English letters and press Space: mera khayal hai → میرا خیال ہے. Free, no sign-up. Copy, edit, or export your Urdu as Word, PDF or image.` | "FREE" is the incumbent's loudest word; both claims are true | "Free" alone does not differentiate from Gate2Home or EngUrdu |
| 5 | Instant + export | `English to Urdu Typing Online – Instant Urdu, Export to Word or PDF \| WriteUrdu` (76) | `Type with English letters, get Urdu script on Space. mera khayal hai → میرا خیال ہے. Free, no account. Export to Word, PDF or image when you are done.` | Export is the one real capability no competitor's snippet mentions; speaks to the desktop/document persona | Longest title; export matters less to the 97% mobile audience |

**Recommendation:** ship **the description from option 1 alone first** (October's E2, additive, keeps every current phrase), leave the title untouched for one 28-day window, then test **title option 2** (Urdu script appended, shortest, never truncates). Reasons: descriptions are not a ranking input, so the first change is safe; the title has been changed seven times in 2026 without moving this query, so it earns a controlled test, not another blind rewrite; option 2 is the only title form that adds the missing cue without lengthening the title.

Proposed final description (155 characters, fits):
`Type Urdu with English letters: mera khayal hai → میرا خیال ہے. Press Space after each word to get Urdu script. Free, no account needed. Copy, edit or download.`

---

## E. Prioritised action plan

**Priority 1 — Immediate (days)**

| Action | Impact | Effort | Confidence | Depends on | Where |
|---|---|---|---|---|---|
| Owner exports the head term (exact) × Pages, Devices, Countries, Dates for 15 Aug – 15 Nov and the last 28 days; URL Inspection for `/` | Enables every reading below | 1 hour | — | GSC access | Save under `docs/evidence/WU-SEO-CTR-001A/2026-11-16/` |
| Ship the homepage `searchDescription` with the worked example (E2) | +0.1–0.3 pt CTR on the typing share (hypothesis) | 1 small PR | Medium | nothing | `seo.config.js:21` → `npm run seo:sync-heads` → `index.html:6`, OG and Twitter tags, JSON-LD |

**Priority 2 — Short term (2–6 weeks)**

| Action | Impact | Effort | Confidence | Depends on | Where |
|---|---|---|---|---|---|
| Phone first screen: bring `#transliterateTextarea` above 839px on Pixel 7 (today 875px) by collapsing the intro and mode-button block until first tap | Retains won clicks; engagement signals | Medium | Medium | PRs #278/#282 already shipped the scaffolding; measure with Product Pulse | Homepage shell CSS/JS (not the textarea or `google_jsapi.js`) |
| Static, crawlable "How it works" block on `/`: three steps plus the spelling table (`kh → خ`, `gh → غ`, `aa → آ`, `ch → چ`…) in initial HTML | AI Overview citability; snippet source | Small | Low–medium (citation not controllable) | nothing; must satisfy `language:check` | `index.html` content section; keep JS enhancement |
| Title test, option 2, only after E2 has one clean 28-day window | +cue for Pakistani readers | Tiny | Low–medium | E2 read | `seo.config.js:21` `searchTitle` |

**Priority 3 — Medium term (1–3 months)**

- Organization JSON-LD: add `sameAs` (YouTube, Facebook, GitHub) and a founding date; the incumbent exposes entity signals and we expose none (`js/seo.js:135`, `seo.config.js` publisher block).
- Internal links: every typing-adjacent page (`/urdu-keyboard`, `/urdu-typing-practice`, `/roman-urdu-transliteration`, `/english-urdu-typing-tutorial`) should link to `/` with the anchor "English to Urdu typing" in static HTML (verify under the WU-SEO-CRAWL-001B static-link rules).
- Keep `/urdu-editor` and the Roman page out of head-term experiments; re-check the Pages cut monthly for ownership drift.

**Priority 4 — Long term**

- A current YouTube how-to ("English to Urdu typing on your phone") linking to `/`; the video pack appeared in 4/4 captures today and 7/7 in October, and the AI Overview now embeds a YouTube video.
- Do **not** build a translation product, new keyword pages, or a Play Store listing just for this SERP. The app slots are won by keyboards with six-figure install bases.

---

## F. Implementation notes (no changes made)

- Metadata source of truth: `seo.config.js` line 21, `home` entry, fields `searchTitle` and `searchDescription` (the `title`/`description` fields feed OG and JSON-LD when the `search*` fields are absent; `js/seo.js:50` resolves `searchDescription || description`).
- After editing, run `npm run seo:sync-heads`; `npm run seo:heads:check` and `npm run seo:check` are in `test:all`. Never hand-edit `index.html:5-6` alone.
- The Urdu locale page `/urdu/` has its own metadata and hreflang pair (`index.html:11-13`); leave it unchanged in the same window.
- Governance: `npm run governance:check` enforces public-language rules; the proposed copy uses none of the forbidden phrases.
- Protected: `#transliterateTextarea`, `google_jsapi.js`, canonical URLs, `_redirects`, the homepage H1.

Example diff (for approval, not applied):

```js
// seo.config.js:21 — searchDescription only
searchDescription: 'Type Urdu with English letters: mera khayal hai → میرا خیال ہے. Press Space after each word to get Urdu script. Free, no account needed. Copy, edit or download.',
```

---

## G. Measurement plan

**Baseline:** use 24 Oct – 14 Nov (22 days): 70 clicks, 55,209 impressions, **0.127% CTR**, position 6.07. This excludes the 19–23 Oct burst at position 4.9. The plain last 28 days (18 Oct – 14 Nov, 0.169%, position 5.86) includes that burst and overstates the base. Because rank moves CTR about fivefold within this SERP (§B3), **compare CTR at matched daily position**, using the §B3 buckets as the reference, not raw before/after averages. Control queries: `urdu typing online` (3.36%), `urdu writing online`, `write urdu` family. Guardrails: `/` total clicks (4,063 per 28 days), `/urdu-editor` clicks, `/stylish-urdu-text-generator` untouched.

| Milestone | What | Target | Read how |
|---|---|---|---|
| Day 0 | Exports; ship E2; note deploy date and first recrawl (URL Inspection) | **Done 2026-11-16:** PR #287 (description) merged 13:08 UTC, PR #288 (spelling hints) merged 13:08 UTC. Recrawl date still to record. | — |
| Day 7 | Confirm the new description is what Google displays (Lahore capture) | displayed | capture script in `../english-urdu-ctr-2026-10/evidence/scripts/serp2.js` |
| Day 30 | First 28-day read of E2 from the recrawl date | CTR in the 6–7 position buckets ≥ 0.18% (from 0.09–0.13%); total ≥ 0.20%, about 140 clicks per 28 days; controls flat ±15% | 28-day sums by daily-position bucket, mobile/desktop, Pakistan/Gulf/other |
| Day 30 | Decide title test (option 2) | start only if E2 did not hurt controls | — |
| Day 60 | Read E2 (second window) and title test (first window) | combined CTR ≥ 0.25%, about 175 clicks per 28 days at current impressions | same cuts |

Rules: one change per URL per 28-day window; never judge on fewer than 28 days; expect impression swings of ±30% week to week (the 24 September week was 2× the median); seasonality around exams and Ramadan-type calendar events should be noted but cannot be modelled from three months of data.

Scenario table (sensitivity only, not a forecast, on the exported 245,442 impressions):

| CTR | Clicks per quarter | Increment vs 279 |
|---|---:|---:|
| 0.114% (actual) | 279 | — |
| 0.5% | 1,227 | +948 |
| 1.0% | 2,454 | +2,175 |
| 1.5% | 3,682 | +3,403 |
| 2.0% | 4,909 | +4,630 |

**Realistic range, built from the real segments:**

| Lever | Basis in the data | Clicks per quarter |
|---|---|---:|
| Today | mobile 0.09% on 237k, desktop 0.83% on 6.6k | 279 |
| Snippet only: mobile 0.09% → 0.15%, desktop 0.83% → 1.2% | modest lift; no rank change | ≈ 440 |
| Snippet plus holding rank near 5–6 | §B3: days at position 5–6 ran 0.147% before any snippet change | ≈ 500–600 |
| Rank near 4 sustained | §B3: days below position 5 ran 0.38% | ≈ 900 |

The realistic 30–60 day target is **0.2–0.25%, about 500–600 clicks a quarter, roughly double today**. That needs the snippet and the first-screen fixes. Anything near 0.4% needs a sustained rank near 4, which content and the AI Overview citation might earn but cannot guarantee. This revises the earlier draft's 0.3–0.6% range downward: the position-matched data shows less headroom from the snippet alone than the site-wide curve suggested.

---

## Final answer: the five changes for the next 30 days, in order

1. **Export the head-term cuts and inspect `/` in Search Console (day 0).** Exports done on 2026-11-16 and folded into §B. URL Inspection for `/` is still open.
2. **Ship the homepage description with the worked example (day 0–1).** The only snippet element never tested, visibly missing against Gate2Home and Easy Urdu Typing, zero ranking risk, reversible in one commit.
3. **Put the text area on the first phone screen (week 1–2).** The win from change 2 is worthless if the click lands on a screen without the tool; today the editor starts 36px below the Pixel 7 fold.
4. **Make the "how it works" steps and spelling table static HTML on `/` (week 2–3).** It is the content the AI Overview is already paraphrasing while citing two competitors; the cheapest shot at the citation slot on screen one.
5. **Start the Urdu-script title test at day 28–30, only if change 2 shows no guardrail damage.** It is the last missing cue the top three listings all share, and it must not overlap change 2's read.

Not in the five: new pages, translation features, title churn before day 28, link buying, or any change to the Roman page or the editor.
