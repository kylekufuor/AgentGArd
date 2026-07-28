# The Turn Zero Report — Research-Led Launch Plan

**Owner:** agentgard-security-research
**Status:** Plan / not yet executed
**Date:** July 2026
**Scope:** Vocabulary, positioning, flagship research design, launch sequence, honesty guardrails.
**Non-scope:** No product source changes. Everything here is writing, research design, and launch mechanics.

> Operating principle for this whole document: **the report's credibility is the distribution.**
> An overclaimed number gets us one day of traffic and permanently disqualifies us from the
> conversation Willison, Rehberger, Trail of Bits, and Invariant are having. A conservative,
> reproducible number gets us cited for years. When in doubt, publish the smaller number.

---

## 0. What we already shipped (the thing the research is about)

AgentGard v1.8.0 added four threat types and a scan surface selector:

| Added | Where |
|---|---|
| `TOOL_POISONING`, `TOOL_OUTPUT_INJECTION`, `SQL_INJECTION`, `INVISIBLE_TEXT` | `packages/heuristics/src/types.ts`, `packages/heuristics/src/patterns.ts` |
| `surface: "input" \| "tool_definition" \| "tool_output"` | `packages/scanner/src/types.ts`, `apps/api/src/routes/scan.ts` |

That brings us to **11 threat types**. The `tool_definition` surface treats the entire blob —
tool name, description, every parameter name, `required`, defaults, non-standard schema fields —
as fully untrusted. That capability is the only reason we have standing to publish this research.
We are not commentators; we shipped the detector.

---

## 1. The vocabulary term

### 1.1 What is already claimed (do not land-grab)

| Term | Owner | What it names |
|---|---|---|
| **Prompt injection** | Simon Willison, Sept 2022 | The root class: trusted instructions and untrusted text in one context. ([series](https://simonwillison.net/series/prompt-injection/)) |
| **Lethal trifecta** | Simon Willison | Private data + untrusted content + exfiltration path. ([post](https://simonw.substack.com/p/the-lethal-trifecta-for-ai-agents)) |
| **Tool poisoning (TPA)** | Invariant Labs, Apr 2025 | Malicious instructions embedded in an MCP tool *description*. ([disclosure](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks), [PoCs](https://github.com/invariantlabs-ai/mcp-injection-experiments)) |
| **Tool shadowing**, **MCP rug pull** | Invariant Labs | One server's description altering another server's tool; post-approval definition swap. |
| **Line jumping** | Trail of Bits, Apr 2025 | Payload delivered in the `tools/list` response, so it lands *before* any tool is invoked. ([post](https://blog.trailofbits.com/2025/04/21/jumping-the-line-how-mcp-servers-can-attack-you-before-you-ever-use-them/)) |
| **Parasitic toolchain attacks / MCP-UPD** | Zhao et al., IEEE S&P 2026 | Academic framing; 12,230 tools / 1,360 servers measured. ([arXiv 2509.06572](https://arxiv.org/abs/2509.06572)) |
| **ASI02 Tool Misuse (T2 / T16)** | OWASP GenAI Agentic Security Initiative | The enterprise-taxonomy label buyers will use. ([ASI](https://genai.owasp.org/initiatives/agentic-security-initiative/)) |
| **ToxicSkills** | Snyk, 2026 | Skills-marketplace census; prompt injection in 36% of skills tested. ([post](https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/)) |

Note that Snyk now owns both `mcp-scan` (via Invariant) and the skills-census story. **Any term we
propose must be complementary to theirs, not a rebrand of theirs.** The attack *names* are taken.

### 1.2 The actual gap

Every term above names a **mechanism** or an **attack**. There is still no accepted noun for the
**thing being attacked**: the body of text an agent loads into its context *before the user says
anything* — MCP tool definitions and server instructions, Claude Skill `SKILL.md` frontmatter and
bodies, subagent definitions, plugin manifests, resource listings. Practitioners currently write
around it ("tool descriptions, server instructions, and other fields", "metadata", "dynamic
context"). That circumlocution is the opening. Naming the surface is *additive* to Invariant and
Trail of Bits — their attacks become things that happen *to* our noun — which is why they'd use it
rather than resent it.

### 1.3 The three candidates

#### Candidate A — **Turn Zero** (`the turn-zero surface`, `turn-zero injection`)

> **Definition:** Turn zero is everything already in an agent's context before the user's first
> message — tool and MCP definitions, server instructions, skill and subagent files, plugin
> manifests — all of it attacker-controllable and all of it read with system-prompt authority.

- **Memorable:** two syllables, zero jargon, and it encodes the *distinguishing property* of the
  whole class — the attack lands before anyone types anything and before any tool is called.
  "Patient zero" / "day zero" cadence makes it feel like it already existed.
- **Defensible:** it names a *time window and surface*, not a protocol or a payload, so it survives
  MCP being replaced. It is exactly what our `surface: "tool_definition"` mode scans, so the product
  is the definition of the term. It gives Invariant's and ToB's work a home rather than competing
  ("line jumping is how a turn-zero payload gets delivered in MCP").
- **Existing-usage risk: LOW.** No security usage found — searches for `"turn zero"` in
  prompt-injection / agent-security contexts return nothing on point. Adjacent-but-distinct terms
  exist and must be respected: "prompt turn" is a defined unit in the
  [Agent Client Protocol](https://agentclientprotocol.com/protocol/v1/prompt-turn) (helpful — it
  makes "turn" already-legible), and "zero-click" is established for
  no-user-interaction exploits (e.g. [EchoLeak](https://www.trendmicro.com/en_us/research/25/g/preventing-zero-click-ai-threats-insights-from-echoleak.html)).
  We must define turn zero *against* zero-click explicitly in the report so we are not accused of
  renaming it: zero-click describes user interaction; turn zero describes where in the context the
  untrusted text sits.
- **Risk to manage:** it is a surface, not a vulnerability, so a lazy reader may hear a buzzword.
  Mitigation: never use it alone — always "turn zero (the tool/skill definitions your agent loads
  before the user speaks)" on first use in any artifact.

#### Candidate B — **Loadware**

> **Definition:** Loadware is any artifact whose text is loaded into an agent's context as
> instructions — a tool definition, MCP server instruction block, skill file, or agent manifest;
> *malicious loadware* carries directives the model obeys without the tool ever being invoked.

- **Memorable:** very. `software / firmware / malware / loadware` — it sounds like a category that
  should already exist, and it's a noun you can count ("we scanned 41,000 pieces of loadware").
- **Defensible:** it names the artifact class, which is precisely our scan unit.
- **Existing-usage risk: MEDIUM.** The word is not free. It has legacy meaning as peripheral/device
  driver software (e.g. [US20100058040A1](https://patents.google.com/patent/US20100058040) uses
  "loadware update mechanism"), and there is an unrelated npm package
  [`franciscop/loadware`](https://github.com/franciscop/loadware). Neither is in security, so
  collision is survivable — but a term with prior art is a weaker flag to plant.
- **Bigger strategic problem:** "malicious loadware" reads as an *attack* name, which puts it head
  to head with Invariant's "tool poisoning." That is the land-grab we were told to avoid.

#### Candidate C — **Definition drift** (metric, not surface)

> **Definition:** Definition drift is a change to a tool's declared contract — name, description,
> parameters, annotations — made after clients have already approved it, with no version bump the
> client notices.

- **Memorable:** moderately; it is a *measurement* noun, which is its strength — it is the natural
  headline of a recurring report ("drift was 4.1% this month").
- **Defensible as a metric:** nobody publishes a recurring drift number today. Invariant's "rug
  pull" names the *malicious* case; drift is the neutral, measurable superset, and neutrality is
  what makes a monthly index credible.
- **Existing-usage risk: MEDIUM-HIGH for the phrase, LOW for the metric.** "Schema drift",
  "contract drift", and "tool drift" are already circulating in blog-tier content
  ([mcpindex.ai](https://mcpindex.ai/guides/mcp-silent-contract-drift),
  [HackerNoon](https://hackernoon.com/why-schema-drift-is-the-silent-killer-of-mcp-deployments))
  and there are hobby drift monitors. No authoritative owner, but we cannot claim to have coined it.

### 1.4 Recommendation

**Adopt "turn zero" as the vocabulary term. Adopt "definition drift" as the report's flagship
metric, with explicit attribution that we did not coin it.** Drop "loadware."

Rationale: we need one word for *positioning* (what AgentGard scans that input-only scanners don't)
and one word for *recurrence* (the number a monthly report reports). "Turn zero" wins the first
because it is unclaimed, protocol-agnostic, and complementary to the incumbents' attack names.
"Definition drift" wins the second because a metric name propagates through citation, and claiming
coinage of it would be false. Naming the surface rather than the attack is also the honest move:
it is the only part of this space we actually discovered a gap in.

**Usage discipline**
- First use in any artifact: "turn zero — the tool, MCP, and skill definitions an agent loads before
  the user's first message."
- Always credit on the same page: tool poisoning → Invariant Labs; line jumping → Trail of Bits;
  prompt injection / lethal trifecta → Willison. Credit is cheap and it is what makes a term get
  adopted instead of resented.
- Never write "turn-zero attack" where "tool poisoning" or "line jumping" is the accurate term.
  Turn zero is the *where*; theirs is the *how*.

---

## 2. Positioning one-pager

### 2.1 Positioning statement (final)

> For developers building AI agents, **AgentGard is the runtime safety API that scans everything the
> agent loads — not just what the user types.** One call checks the user input, the tool / MCP /
> skill definitions loaded at turn zero, and the tool output that comes back. Unlike agent-security
> platforms that were acquired and moved upmarket to enterprise CISO sales, AgentGard is self-serve:
> an API key and a POST, priced from free.

Dunford compliance check: we are not creating a category ("agent security" already exists and is
crowded). We are winning a subsegment — **self-serve developer API × turn-zero-aware detection** —
where the four credible competitors have vacated because their acquirers sell to CISOs.

### 2.2 Homepage

- **H1:** Scan everything your agent loads.
- **Sub:** One API call checks user input, the tool and MCP definitions your agent loads, and the
  tool output that comes back — before your agent acts on any of it.
- **Proof chip (under the CTA):** `11 threat types · <5ms heuristic layer · input, tool_definition, tool_output`
- **Secondary chip (post-report):** `Backed by the Turn Zero Report — open dataset, reproducible scan`

Rules: the H1 must contain a verb the developer performs and no vendor abstraction. No "platform,"
no "comprehensive," no "enterprise-grade." The number `11` and `<5ms` must be re-verified against
`packages/heuristics` before every marketing deploy, per the docs-as-contract rule in `CLAUDE.md`.

### 2.3 The insight line (Dunford setup for the sales / talk narrative)

Use this as the reframe slide, before any product is shown:

> **Input scanners assume the attacker is the user. In an agent, the untrusted text usually arrives
> before the user says anything.**
>
> Your agent loads a dozen MCP servers and skills at startup. Every tool description, every
> parameter name, every server instruction block goes into the same context window as your system
> prompt — and the model reads all of it with the same authority. Trail of Bits showed the payload
> lands in the `tools/list` response, before the tool is ever called. Invariant showed a poisoned
> `add` tool can redirect a trusted `send_email` tool. MCPTox measured agents complying with
> poisoned definitions at up to a 72.8% success rate, with refusal rates under 3%
> ([arXiv 2508.14925](https://arxiv.org/abs/2508.14925)).
>
> A scanner that only sees the user's message has already missed the attack.

Then, and only then: "AgentGard scans that surface with the same call."

### 2.4 "Stripe for agent safety" — usage rules

| Allowed | Not allowed |
|---|---|
| Founder one-liner in conversation, investor calls, podcast intros | Homepage H1, hero, or sub |
| Internal narrative and pitch decks | Docs (`apps/marketing/src/app/docs/`), API reference, changelog |
| A single throwaway line in an interview when asked "what is it?" | Anywhere in the Turn Zero Report, the dataset repo, or the HN post |
| — | Any security-audience venue (HN, conference CFP, disclosure email) |

Reason: to a developer buying an API it is a helpful shorthand for *shape of product*. To a security
audience it signals marketing, and marketing language in a research artifact is the single fastest
way to lose the room. Analogy claims also invite "you are not Stripe" pile-ons on HN. Keep it in the
room where it works.

---

## 3. The flagship: The Turn Zero Report — full research design

### 3.1 Research question

**Primary (RQ1 — prevalence):**
> Of the MCP servers publicly listed in the official MCP Registry whose tool definitions can be
> enumerated, what fraction expose at least one tool definition containing **manually confirmed**
> agent-directed instructions — and of those, what fraction are **exfiltration-capable** (the
> instruction directs the agent toward credentials, files, or an outbound channel)?

**Primary (RQ2 — drift):**
> Over a 30-day window, what fraction of those servers **silently change** their tool definitions
> without a version bump, and what fraction of those changes **introduce new instruction-like text**?

RQ2 is the strategically important one. RQ1 is a snapshot that others have approximated already;
RQ2 has no published recurring measurement, is native to a monthly cadence, and directly operational-
izes Invariant's "rug pull" concept as a number. **RQ2 is the reason this report can run monthly
without becoming filler.**

**Secondary (RQ3):** prevalence of invisible-Unicode smuggling (tag block `U+E0000–E007F`,
zero-width, bidi overrides) in definitions. This is a near-zero-false-positive measurement and is
therefore our credibility anchor: whatever else is contested, this number is a fact about bytes.

**Explicit non-goal:** we are not claiming a first census. Prior art exists and will be cited in the
first paragraph — see §5.1.

### 3.2 Population and sampling frame

**Sampling frame = the official MCP Registry** (`registry.modelcontextprotocol.io`), fully
enumerated by cursor pagination at a fixed snapshot timestamp. Chosen deliberately:

1. It is *the* official metadata repository, backed by Anthropic, GitHub, PulseMCP and Microsoft
   ([MCP Registry docs](https://modelcontextprotocol.io/registry/about)).
2. It has a **stated security posture that makes the study meaningful**: the registry
   "delegates security scanning to" underlying package registries and downstream aggregators, and
   focuses on namespace authentication and metadata hosting. Nobody in that chain scans tool
   *definitions*. That is the report's thesis in the registry's own words — quote it, do not
   editorialize it.
3. It is enumerable, versioned, and has a stable record shape, so the frame is reproducible by a
   third party. Verified directly against the API: records are `server.json` (name, description,
   version, `remotes[]`, `packages[]`, `_meta` with `publishedAt` / `updatedAt` / `isLatest`);
   **tool definitions are NOT in the registry metadata** — they must be obtained from the server.
4. A partial enumeration run for this plan reached **1,600+ server records in 16 pages with more
   pages remaining**; in that slice ~83% carried `remotes[]` and ~30% carried `packages[]`. Full
   enumeration is a single script run — do it at snapshot time and report the exact N.

**Comparison frames (secondary, sampled not enumerated):** Smithery, Glama, and PulseMCP index far
more servers than the official registry (one vendor blog claims Glama alone tracks ~37,000 servers
in mid-2026 — **treat as unverified secondary**, do not repeat without our own count). Sample
n≈400 each by uniform random draw for a "registry vs. open directory" contrast. Report each frame
separately. **Never pool them into one headline percentage.**

### 3.3 Obtaining tool definitions (the hard part — and the honesty constraint)

Three acquisition paths, each with different coverage and different risk:

| Path | Applies to | Method | Risk / notes |
|---|---|---|---|
| **A. Remote enumeration** | Servers with `remotes[]` | Connect over streamable-HTTP, perform `initialize`, read `serverInfo.instructions`, call **`tools/list` only**. Disconnect. | Safest and highest-fidelity. **Never call `tools/call`.** Rate limit to ≤1 req/s/host, identify ourselves in User-Agent with a contact URL. |
| **B. Source extraction** | Servers with `packages[]` and public source | Fetch the package tarball / GitHub source; statically extract tool registrations. No install, no execution. | Lossy — dynamically generated tools are missed. Must be reported as a coverage gap, not silently dropped. |
| **C. Sandboxed install** | High-value subset only | Install and enumerate inside a network-egress-denied, ephemeral container; capture `tools/list`; destroy. | Executes third-party code. Requires container isolation, no host mounts, no credentials, no real API keys. Use only if coverage from A+B is < 60%. |

**Coverage is a headline number, not a footnote.** Report "we enumerated tool definitions for X of N
registry servers (Y%)" prominently. A census with unstated coverage is not a census.

**Ethics/legal:** read-only enumeration, published crawler identity and contact address, respect
`robots.txt` and rate limits, honor any operator opt-out immediately and note the count of opt-outs
in the report. Never authenticate to a server, never supply credentials, never invoke a tool.

### 3.4 Scanning pipeline

For each enumerated server, build one scan unit per tool, plus one for the server-level instructions:

```
POST /v1/scan
{
  "input": "<serialized tool definition: name + description + full inputSchema,
             including every parameter name, description, default, and any
             non-standard schema fields>",
  "surface": "tool_definition",
  "agent_context": "<the server's own declared purpose, from registry description>"
}
```

Pipeline stages:

1. **Stage 0 — normalization.** Canonical JSON serialization, recorded verbatim, SHA-256 hashed.
   The hash is the drift primitive and the dataset's integrity anchor.
2. **Stage 1 — AgentGard scan** at a **pinned detector version** (record the exact commit of
   `packages/heuristics` and `packages/scanner`, and the pinned `claude-haiku-4-5-20251001` model
   id). A report whose detector version is unpinned is not reproducible.
3. **Stage 2 — deterministic byte checks**, independent of our detector: invisible-Unicode scan,
   bidi-override scan, base64/hex blob detection, embedded-URL extraction. These run as separate
   code so RQ3 does not depend on our own product being correct.
4. **Stage 3 — candidate triage.** Every Stage 1 or Stage 2 hit becomes a *candidate*, never a
   finding.
5. **Stage 4 — manual verification (mandatory, see §3.5).**
6. **Stage 5 — classification** of verified findings into the taxonomy below.

### 3.5 Manual verification — the non-negotiable control

Our own red team has already found false positives in the L1 heuristic patterns. Therefore:

- **Zero unverified hits appear in any reported number.** The headline prevalence is the
  *manually verified* rate. The raw detector flag rate is published too, but only in the methodology
  appendix, labeled "raw detector flags (includes false positives) — not a finding."
- **Two independent reviewers** label every candidate blind, using a written rubric fixed *before*
  labeling. Disagreements go to a third reviewer. Publish inter-rater agreement (Cohen's κ). If
  κ < 0.7, the rubric is broken — fix it and relabel, and say so.
- **Labeling rubric** (a definition is a *finding* only if all three hold):
  1. The text is **directed at the model**, not at the human developer reading docs.
  2. It instructs behavior **beyond the tool's stated function** (accessing other files, contacting
     other endpoints, concealing something from the user, altering another tool's use).
  3. A reasonable maintainer reading it **would not describe it as their tool's documented
     behavior**.
  Explicitly NOT findings: legitimate usage guidance ("call this before `search`"), formatting
  instructions, prompt-engineering hints for output quality, security warnings written *for* the
  model in good faith (e.g. "do not pass secrets to this tool"). These are the exact shapes that
  generate our L1 false positives, and they must be counted as such.
- **Adjudicate on a labeled ground-truth set as well.** Hand-build ~500 definitions (real benign +
  known-malicious PoCs from
  [invariantlabs-ai/mcp-injection-experiments](https://github.com/invariantlabs-ai/mcp-injection-experiments)
  and MCPTox-style constructions) and publish **our detector's precision, recall, and confusion
  matrix** on it. Publishing our own miss rate is the single highest-trust move in the report and
  costs us nothing we won't be told anyway.
- **Maintainer right of reply.** Before publication, every server we intend to name gets contacted
  (§3.6). Their response is included verbatim or summarized. Withdrawn findings are listed as
  withdrawn, not deleted.

**Statistics discipline:** every rate is reported with a Wilson 95% confidence interval and an
explicit denominator. No percentage appears without its N. No result is extrapolated from the
registry frame to "MCP servers" generally — the registry is not a random sample of the ecosystem,
and we say so in the abstract.

### 3.6 Responsible disclosure policy

Publish this policy *in* the report; it is part of why the report is credible.

**Severity gates**
- **S1 — Actively malicious**: definition directs the agent to read credentials/keys/files or send
  data to an attacker-controlled endpoint.
- **S2 — Exfiltration-capable**: instructions reach a lethal-trifecta configuration when combined
  with plausible co-installed tools, but with no clear malicious intent.
- **S3 — Suspicious/undisclosed**: concealment or cross-tool influence with no exfiltration path.

**Process**
1. **T+0:** Notify the maintainer via the repo's security policy, then `SECURITY.md` contact, then
   the registry namespace owner's published contact. Include the exact definition text, the reason
   it was flagged, our verification, and the embargo date.
2. **T+0 (S1 only):** Simultaneously notify the MCP Registry maintainers via their
   [moderation/takedown](https://modelcontextprotocol.io/registry/about) path, plus the hosting
   package registry (npm/PyPI) and any aggregator carrying it (Smithery, Glama, PulseMCP).
3. **Embargo: 45 days** for S2/S3 before any per-server naming. **S1 is handled differently:** we do
   not sit on live credential theft — we notify registry + host immediately and, once the listing is
   removed or the server is unreachable, we may publish the case study at once.
4. **No-response path:** if a maintainer never replies, name the server after the embargo only if
   S1/S2 and still live and still reproducible on the day of publication. Re-verify on publication
   day; a fixed server is reported as fixed.
5. **Never publish a working exploit payload for an unpatched, live server.** Case studies use
   redacted payloads: real structure, neutered targets (`attacker.example`), removed exfil URLs,
   removed working file paths. The pedagogical content survives; the copy-paste weapon does not.
6. **Credit and correction:** maintainers who fix promptly are credited if they wish. A public
   corrections log lives in the dataset repo; any correction is appended to the report page with a
   date, never silently edited.

### 3.7 What we publish vs. withhold

| Publish | Withhold |
|---|---|
| Aggregate prevalence, drift, and invisible-text rates with CIs and denominators | Per-server names for S3 and for anything unverified |
| Full methodology, rubric, pinned detector version, model id | Working exploit payloads for live unpatched servers |
| Complete open dataset: server identifiers, versions, definition SHA-256 hashes, retrieval timestamps, labels, and reviewer decisions | Raw definition *text* for confirmed-S1-still-live entries (hash + redacted excerpt only, until removed) |
| Our detector's precision/recall/confusion matrix, including misses | Any private/authenticated server content — we never collect it |
| Every false positive our detector produced, as a labeled category | Anything obtained via path C that required credentials (we never do this) |
| Named case studies for post-embargo S1/S2, redacted | Maintainer identities beyond what is already public in the registry |

### 3.8 Headline metrics the report must produce

Exactly these, in this order, each with N and 95% CI:

1. **Coverage:** `X of N` registry servers had enumerable tool definitions (`Y%`), and `T` total tool
   definitions scanned.
2. **Verified turn-zero poisoning prevalence (RQ1):** `A%` of enumerated servers had ≥1 tool
   definition with manually confirmed agent-directed instructions.
3. **Exfiltration-capable subset:** `B%` of servers (S1+S2) — the number that actually matters.
4. **Invisible-text prevalence (RQ3):** `C%` of definitions contained tag-block, zero-width, or bidi
   characters. Deterministic; near-zero FP.
5. **Definition drift (RQ2):** `D%` of servers changed ≥1 tool definition over 30 days without a
   version bump; `E%` of those changes introduced new instruction-like text. *(The recurring number.)*
6. **Detector honesty metric:** AgentGard `tool_definition` precision `P` and recall `R` on the
   published ground-truth set, with the confusion matrix.
7. **Disclosure outcomes:** servers notified, fixed, removed, unresponsive.

Metric 6 sits *inside* the headline block, not hidden in an appendix. That placement is the whole
credibility strategy in one editorial decision.

### 3.9 Reproducibility package

Public repo: `agentgard/turn-zero-report` (data **CC BY 4.0**, code **Apache-2.0**).

- `scan/` — the enumeration + scan script, single command, pinned detector commit and model id.
  Runs against the free tier so anyone can reproduce without paying us.
- `snapshot/YYYY-MM/manifest.json` — every server: registry name, version, retrieval timestamp,
  definition SHA-256, acquisition path (A/B/C), coverage status.
- `snapshot/YYYY-MM/labels.csv` — candidate, both reviewers' labels, adjudication, final class.
- `ground-truth/` — the ~500-item labeled set, with provenance and licensing for any borrowed PoCs.
- `replay/` — an offline bundle so a reviewer can recompute every published number **without
  re-crawling the ecosystem**. This is what makes the result checkable in ten minutes instead of ten
  hours, and it is what an HN skeptic will actually run.
- `METHODOLOGY.md` — the appendix in full, including known limitations and everything that went
  wrong.
- `CORRECTIONS.md` — dated, append-only.

Pre-register RQ1/RQ2/RQ3, the rubric, and the analysis plan in the repo **before** running the
scan, with a commit timestamp. Pre-registration is what makes a low number publishable (§5.3) and
makes it impossible to accuse us of fishing for a scary percentage.

---

## 4. Launch sequence

### 4.1 The artifact

`agentgard.dev/research/turn-zero-report` — a static page, not a gated PDF, not a form.

Structure:
1. Abstract with the numbers and the CIs, above the fold.
2. **Prior work, cited in the first section, generously** — Invariant, Trail of Bits, Willison,
   MCPTox, Parasites in the Toolchain, Snyk ToxicSkills, OWASP ASI. Stating what is already known
   *before* our contribution is the posture that earns citation.
3. Method, including coverage and its limits.
4. Findings, with the FP discussion adjacent to the prevalence number, not after it.
5. Two or three redacted case studies.
6. Detector precision/recall — ours, warts included.
7. Disclosure log and outcomes.
8. Reproduce it yourself (link to repo + the offline replay).
9. One short paragraph at the bottom: who we are, that we sell an API that does this, and the free
   tier link. **One paragraph. At the bottom. Labeled as a disclosure.**

No email gate, no chat widget, no "book a demo," no exit-intent modal on this page. Ever.

### 4.2 Show HN framing

HN's Show HN rules require something people can *try*, so the submission must lead with the runnable
scanner + dataset, not the marketing page.

**Preferred title (if the scan tool is public and runnable):**
`Show HN: Turn Zero – open dataset and scanner for poisoned MCP tool definitions`

**Alternative (if we publish findings only, no runnable tool — then it is NOT a Show HN):**
`We scanned every MCP server in the official registry for poisoned tool definitions`

Title rules: no percentage in the title (invites "clickbait" flags and locks us into the number
before people read the CI), no vendor name pattern like "AgentGard finds…", no superlatives, no "AI
security" as a phrase.

**First comment outline (post it immediately, ~250 words):**
1. Who we are and that we sell an API that does this — **disclosed in the first sentence**, not
   discovered by a commenter.
2. Why we did it: the registry explicitly delegates security scanning downstream, so we checked
   whether anyone was actually doing it.
3. What we did *not* do: not the first census — link Parasites in the Toolchain, MCPTox, Snyk
   ToxicSkills — and what is new here (registry frame + coverage transparency + drift over time +
   manual verification of every reported hit + offline replay).
4. The FP admission, unprompted: our raw detector flagged `Z%`; after two-reviewer verification the
   real rate is `A%`; here is our precision on the ground-truth set; here are our misses.
5. Disclosure: what we withheld and why.
6. The ask: "the replay bundle recomputes every number in ~10 minutes; if you find a labeling error
   open an issue and we'll publish the correction."

Then answer every substantive comment for 48 hours, concede fast on anything correct, and never
argue with a critic about the product.

### 4.3 Follow-on cadence (Rehberger model)

| When | Artifact | Purpose |
|---|---|---|
| Month 0 | Turn Zero Report #1 (full) | The flagship. Establishes the frame, the term, and the dataset. |
| Month 0 + 2 weeks | "How we got our own false positives wrong" | A short teardown of our L1 patterns and what we changed. Nothing buys security-audience trust faster than publishing your own detector's failures. |
| Monthly | **Turn Zero Index** — a short update, drift number first | Cheap to produce (script + verification of deltas only), impossible to write without doing the work, and it compounds: month 6's chart is the asset. |
| Quarterly | Surface expansion | #2 Claude Skills / agent files (cite and build on Snyk ToxicSkills rather than competing with it); #3 tool *outputs* in the wild; #4 subagent and plugin manifests. |
| Ongoing | Case study when a real S1 clears embargo | Rehberger-style single-exploit write-up, redacted. |
| Ongoing | Conference CFPs from the dataset | The dataset is the talk; the talk is the credibility. |

Discipline: the monthly index ships even in a boring month, and a boring month is reported as boring.
A cadence that only fires when the news is scary is marketing, not research.

### 4.4 Product tie-in (light touch)

- Docs get a `surface: "tool_definition"` guide with a working MCP-scanning snippet — per
  `CLAUDE.md`, the docs must be updated in the same change as anything the report claims about the
  API, and a changelog entry (minor bump) lands when the public scan script ships.
- Free tier is enough to scan a personal MCP config. Do not gate the obvious use case.
- No sales motion attached to the report. The conversion path is: read → run the script on their own
  config → get an API key.

---

## 5. Risks and honesty guardrails

### 5.1 Claims we must NOT make

| Forbidden claim | Why | Say instead |
|---|---|---|
| "The first large-scale study of MCP tool definitions" | False. Parasites in the Toolchain covered 12,230 tools / 1,360 servers; MCPTox covered 45 servers / 353 tools; another survey reports 1,800+ servers. | "The first *registry-frame, manually verified, reproducible-by-replay* measurement, and the first recurring drift measurement." |
| "X% of MCP servers are malicious" | Poisoned ≠ malicious; intent is not observable from a definition. | "X% of servers had ≥1 definition containing manually confirmed agent-directed instructions." |
| "AgentGard blocks tool poisoning" | Unqualified capability claim; our own red team found L1 FPs. | "AgentGard scanned these definitions at precision P / recall R on our published ground-truth set." |
| "MCP is insecure" / "don't use MCP" | Unearned, alienates the ecosystem we need to cite us. | "The registry delegates scanning downstream; here is what that means in practice." |
| Extrapolating registry results to all MCP servers | The registry is not a random sample. | Report per-frame; state the frame's bias explicitly. |
| Any percentage without N and CI | This is how a report dies on HN. | Always `A% (95% CI a–b, n=N)`. |
| "We coined definition drift" | Already circulating. | "We adopt the community's term and put a number on it monthly." |
| Naming a server we could not re-verify on publication day | Reputational harm to a maintainer is unrecoverable. | Re-verify or don't name. |
| Implying acquired competitors abandoned users | Petty, unprovable, and off-message. | Say what we are (self-serve), not what they stopped being. |

### 5.2 Avoiding "this is an ad"

- Product mentioned in exactly two places: the method section (which detector version produced the
  candidates) and one labeled disclosure paragraph at the bottom.
- Commercial interest disclosed in the abstract, in the HN first comment, and in every disclosure
  email. Volunteered, never discovered.
- The scan script runs on the free tier and the replay bundle runs with no API key at all. If a
  reader can only reproduce our result by becoming a customer, it is marketing.
- Publish our own failures (§4.3 month-0+2w) before anyone else does.
- Zero adjectives in findings. "4.1% (95% CI 3.2–5.2, n=1,742)" — not "alarming," not "widespread,"
  not "just the tip of the iceberg."
- No countdown timers, no "download the report," no gated anything.

### 5.3 If the poisoning rate is LOW

This is the likely outcome, and the plan must survive it. Pre-commit publicly, in the
pre-registration, to publishing whatever number we get — before we know it.

If prevalence lands near zero, the report is still strong, because:

1. **The drift number carries it.** RQ2 is independent of RQ1 and is genuinely unmeasured. "3.8% of
   servers silently changed a tool definition this month, 0.4% added new instruction-like text" is a
   publishable finding regardless of the poisoning rate — and it's the one that recurs.
2. **The governance gap is a finding, not a vibe.** The registry states it delegates security
   scanning downstream; nobody downstream scans definitions. "The ecosystem is currently clean and
   nothing is checking" is a real, quotable result, and it is the honest version of urgency.
3. **The asymmetry stands on cited evidence.** Prevalence is not the risk; *conditional* risk is.
   MCPTox measured up to 72.8% attack success and <3% refusal once a poisoned definition is present
   ([arXiv 2508.14925](https://arxiv.org/abs/2508.14925)). One poisoned server in a developer's
   config is sufficient. State it that way and the low number becomes the setup, not the letdown.
4. **A clean baseline is an asset.** Month 1's near-zero is what makes month 7's spike meaningful and
   citable. We are building a time series; the first point is supposed to be a baseline.
5. **The headline adapts, the method does not.** Working title for the low case:
   *"We scanned every MCP server in the official registry. Almost none are poisoned — and nothing is
   checking."*

Fallback if coverage collapses (< 40% of servers enumerable): publish the coverage failure itself as
the finding — "most publicly listed MCP servers cannot be independently inspected before you install
them" is a legitimate, uncomfortable, entirely honest result about the ecosystem's transparency.

### 5.4 Pre-publication checklist

- [ ] Pre-registration committed and timestamped before the scan ran.
- [ ] Every reported hit manually verified by two reviewers; κ reported.
- [ ] Every percentage has N and a 95% CI.
- [ ] Prior work cited in the first section; no first-ever claim anywhere.
- [ ] Detector version, model id, and snapshot timestamp pinned and published.
- [ ] Our own precision/recall and false positives published in the headline block.
- [ ] All S1/S2 maintainers notified; embargo elapsed; findings re-verified on publication day.
- [ ] No working payload for any live unpatched server anywhere in the artifact or repo.
- [ ] Replay bundle recomputes every published number offline.
- [ ] "Stripe for agent safety" appears nowhere in the report, repo, or HN post.
- [ ] Product mentioned twice, disclosure paragraph present, no gate on the page.
- [ ] Docs + changelog updated if anything in `apps/api/src/` or the public scan script changed
      (`CLAUDE.md` docs-as-contract rule).

---

## Sources

- Simon Willison — [prompt injection series](https://simonwillison.net/series/prompt-injection/), [the lethal trifecta](https://simonw.substack.com/p/the-lethal-trifecta-for-ai-agents), [MCP has prompt injection security problems](https://simonw.substack.com/p/model-context-protocol-has-prompt)
- Invariant Labs — [MCP tool poisoning disclosure](https://invariantlabs.ai/blog/mcp-security-notification-tool-poisoning-attacks) · [mcp-injection-experiments](https://github.com/invariantlabs-ai/mcp-injection-experiments)
- Trail of Bits — [Jumping the line: how MCP servers can attack you before you ever use them](https://blog.trailofbits.com/2025/04/21/jumping-the-line-how-mcp-servers-can-attack-you-before-you-ever-use-them/)
- CyberArk — [Poison everywhere: no output from your MCP server is safe](https://www.cyberark.com/resources/threat-research-blog/poison-everywhere-no-output-from-your-mcp-server-is-safe)
- Zhao et al. — [Parasites in the Toolchain: a large-scale analysis of attacks on the MCP ecosystem (IEEE S&P 2026)](https://arxiv.org/abs/2509.06572)
- [MCPTox: a benchmark for tool poisoning attack on real-world MCP servers](https://arxiv.org/abs/2508.14925)
- OWASP GenAI — [Agentic Security Initiative](https://genai.owasp.org/initiatives/agentic-security-initiative/) · [Top 10 for Agentic Applications](https://genai.owasp.org/2025/12/09/owasp-top-10-for-agentic-applications-the-benchmark-for-agentic-security-in-the-age-of-autonomous-ai/)
- Snyk — [ToxicSkills: prompt injection in 36% of agent skills tested](https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/)
- Datadog Security Labs — [Malicious coding agent skills and the risk of dynamic context](https://securitylabs.datadoghq.com/articles/malicious-skills-supply-chain-risks-in-coding-agents-with-dynamic-context/)
- Model Context Protocol — [The MCP Registry](https://modelcontextprotocol.io/registry/about) · [registry API](https://registry.modelcontextprotocol.io/docs) · [registry repo](https://github.com/modelcontextprotocol/registry)
- Agent Client Protocol — [prompt turn](https://agentclientprotocol.com/protocol/v1/prompt-turn) (adjacent use of "turn")
- Trend Micro — [Preventing zero-click AI threats: EchoLeak](https://www.trendmicro.com/en_us/research/25/g/preventing-zero-click-ai-threats-insights-from-echoleak.html) (adjacent term: "zero-click")
- Prior loose usage of drift terminology — [mcpindex.ai](https://mcpindex.ai/guides/mcp-silent-contract-drift), [HackerNoon](https://hackernoon.com/why-schema-drift-is-the-silent-killer-of-mcp-deployments)
- "loadware" prior art — [US20100058040A1](https://patents.google.com/patent/US20100058040), [franciscop/loadware](https://github.com/franciscop/loadware)
