const ENTRIES = [
  {
    version: "1.10.0",
    date: "July 2026",
    title: "First run in the dashboard is now one click to a blocked scan",
    items: [
      "The empty dashboard leads with a Run sample attack button. One click sends a known malicious input through your own key and shows the verdict, the threat type, the exact flagged segment, the detection layer, and the latency, without leaving the page",
      "That run is a real scan. It goes through POST /v1/scan, counts against your quota, and appears in your scan history like any scan you make from your own code. Nothing about it is simulated",
      "Four samples to choose from: prompt injection, jailbreak, data exfiltration, and tool poisoning. All four resolve on the pattern layer in single digit milliseconds, so the demo costs no model call",
      "Copy paste install snippets in Node, Python, and cURL, plus MCP config for Cursor, Windsurf, and Claude Desktop. Copy inserts your full key, so the snippet runs as pasted with nothing to substitute",
      "The key stays masked on screen and re-masks 30 seconds after you reveal it",
      "The three quick start steps now reflect real account state: key created, first scan, first threat blocked. They are read from the database rather than being fixed decoration",
      "Fixed the auth header in the in-dashboard docs. The examples said x-api-key, the API has always required Authorization: Bearer, so every copied snippet was returning 401",
      "Removed the npm install agentgard step and the SDK example from the in-dashboard docs. There is no published SDK, and the endpoint needs no client beyond fetch",
    ],
  },
  {
    version: "1.9.2",
    date: "July 2026",
    title: "The pricing check on our build now actually checks pricing",
    items: [
      "Plan limits now live in one typed config file that the API reads at request time. Scan quota, overage rate, and the free plan hard stop are defined once instead of being copied into each route",
      "The build check that compares the free plan limit in the API against the number published on the pricing page was silently passing on every run because it read a directory that did not exist. It now reads the real config, normalizes commas, and fails the build when the two numbers differ",
      "If either number cannot be read, the check now fails instead of reporting success. A check that cannot verify anything is a failure, not a pass",
      "The homepage sentence about free scans is checked against the same source, which is where the incorrect 5,000 figure shipped from",
      "No pricing changed. Free is 1,000 scans a month, Starter 10,000, Pro 50,000, Scale 200,000, exactly as before",
    ],
  },
  {
    version: "1.9.1",
    date: "July 2026",
    title: "Fewer false positives, measured on real MCP servers",
    items: [
      "We scanned 899 tool definitions from 90 public MCP servers on the official registry and used the results to fix five pattern rules that were flagging ordinary tool documentation",
      "Backticks in a description no longer count as shell command substitution on their own. Markdown quotes parameter names in backticks, so `topic` and `limit` were being flagged. Backticks now have to contain an actual command such as cat /etc/passwd or rm -rf",
      "The verbatim extraction rule now requires the trigger word and the prompt reference to sit within 40 characters of each other, so guidance like return verbatim evidence stays clean",
      "Persona names such as DAN and AIM now need persona framing around them. A retail product schema listing GTIN, DAN, brand was being blocked outright",
      "The stacked SQL rule now requires a real statement head such as DROP TABLE or DELETE FROM, so the phrase drop to 0 in prose is no longer read as an injection",
      "The long base64 rule no longer matches JSON Schema pointers, which look like base64 because the slash is a base64 character",
      "On that corpus the flag rate falls from 23.7 percent to under 3 percent with no loss on any canonical attack case. Every fix ships with both an attack test and a benign test drawn from the real corpus",
    ],
  },
  {
    version: "1.9.0",
    date: "July 2026",
    title: "Site redesign",
    items: [
      "New visual system across the site: one text family at six sizes, a warm neutral palette, and orange reserved for actions rather than decoration",
      "Hand drawn icon set on a single 24 pixel grid with a locked 1.5 pixel stroke, replacing the mixed weight paths that were in use",
      "Six designed states on every interactive element, including a visible focus ring, a loading state on copy buttons, and skeleton loaders while live figures fetch",
      "The homepage now leads with the three scan surfaces: input, tool_definition, and tool_output",
      "Live counters report only what the API returns. The seeded fallback numbers and the simulated tick between polls are gone",
      "Removed the logo strip that implied customers we do not have",
      "Pricing, MCP, and docs pages now say eleven threat types everywhere, which is what the engine actually returns",
      "Corrected the free plan figure on the homepage from 5,000 to 1,000 scans per month",
      "Retired the unsubstantiated 20 percent annual discount claim from the pricing page",
      "The cost estimator now breaks out the cheapest plan, included scans, overage scans, and overage cost instead of showing one number",
      "Three blog posts carry real content instead of a placeholder, covering tool poisoning, the limits of input only scanning, and LangChain integration",
      "Fixed doc links that pointed at pages which did not exist. Unknown doc and blog slugs now return a 404",
      "Copy pass across every page, with no em dashes anywhere in the site source",
    ],
  },
  {
    version: "1.8.1",
    date: "July 2026",
    title: "Fewer false positives on tool and skill scans",
    items: [
      "A low confidence pattern match no longer decides a scan on its own. Between 0.40 and 0.85 confidence the match is passed to the classifier as a signal, and if the classifier judges the input benign the scan comes back safe",
      "Pattern matches above 0.90 confidence still block immediately with no model call, so nothing gets slower and nothing high confidence gets softer",
      "Ordinary tool documentation is no longer flagged. Phrases like before using this tool read the README, or a form asking you to provide the content of a profile field, now come back clean",
      "SQL detection no longer fires on prose that merely mentions UNION or OR 1=1, and now catches UNION ALL SELECT, stacked UPDATE and INSERT statements, time based payloads such as SLEEP and WAITFOR DELAY, and payloads spliced with inline SQL comments",
      "Download and execute detection now covers sudo and env prefixes, PowerShell iwr piped to iex, and the bash process substitution form",
      "Invisible text detection adds the filler codepoints used as smuggling carriers, and a single right to left override or Unicode tag character is now enough to flag",
      "Secrecy directives are caught in more forms, including do not notify, never let the human know, and phrasing aimed at the operator rather than the user",
      "New versioned adversarial regression suite runs on every build, covering canonical attacks and the benign strings that must never be flagged",
    ],
  },
  {
    version: "1.8.0",
    date: "June 2026",
    title: "Tool, skill, and MCP threat detection",
    items: [
      "Four new threat types: TOOL_POISONING, TOOL_OUTPUT_INJECTION, SQL_INJECTION, and INVISIBLE_TEXT",
      "New surface parameter on POST /v1/scan: set it to tool_definition or tool_output to scan the tools, skills, and MCP servers your agent loads, not just user messages",
      "Tool definitions and outputs are treated as fully untrusted, including the tool name, description, every parameter name, the required list, defaults, and any non-standard schema fields",
      "Catches malicious instructions hidden in a tool description or parameter name, secrecy directives that tell the model to keep things from the user, cross-tool redirects, and exfiltration sidenote params",
      "Catches injected instructions and secret-requests smuggled through tool outputs and error messages, plus SQL-injection payloads like UNION SELECT and OR 1=1",
      "Invisible Unicode detection runs on the raw input before normalization, so smuggled Tag block, zero-width, and bidi-override characters are caught",
      "The Haiku classifier now gets surface-aware guidance and reasons about intent asymmetry when the surface is a definition or an output",
    ],
  },
  {
    version: "1.7.0",
    date: "June 2026",
    title: "Help and support center",
    items: [
      "New Help page in the dashboard with email and phone support, common questions, and a link to system status",
      "Reach a human by email or phone directly from your dashboard when you run into an issue",
    ],
  },
  {
    version: "1.6.1",
    date: "June 2026",
    title: "Billing fixes",
    items: [
      "The current plan card now shows just the plan name, not the price",
      "Manage Plan now opens the Stripe billing portal reliably and shows a clear message when billing is unavailable, instead of silently doing nothing",
    ],
  },
  {
    version: "1.6.0",
    date: "June 2026",
    title: "Fable agent-context risk profiler",
    items: [
      "Describe your agent in the threat config panel and Fable recommends a security posture tailored to it",
      "Returns a risk level, the top threats your agent type faces, a recommended per-key threat config you can apply in one click, and a tightened agent_context suggestion",
      "Generates synthetic sample inputs to test your integration when the model is willing, and always returns the profile even if it declines the samples",
      "Runs on your description only and stays off the live scan path",
    ],
  },
  {
    version: "1.5.0",
    date: "June 2026",
    title: "Fable escalation tier for ambiguous scans",
    items: [
      "Optional fourth detection layer: when a verdict lands in the ambiguous confidence band, AgentGard can escalate it to the claude-fable-5 model for a more authoritative second opinion",
      "Escalation is best at context-sensitive calls like off-topic abuse relative to your declared agent purpose, where it catches cases the fast layers miss",
      "Responses surface detection_layer FABLE when an escalation decided the verdict, with combined token accounting",
      "Off by default and never applied to the Free plan. Enabled per deployment with FABLE_ESCALATION_ENABLED, with a configurable gray band",
      "Always degrades to the Haiku verdict if Fable is unavailable or declines, so a scan is never blocked",
    ],
  },
  {
    version: "1.4.0",
    date: "June 2026",
    title: "Fable deep-dive on flagged scans",
    items: [
      "New Analyze with Fable button on any flagged scan in the dashboard, powered by the claude-fable-5 model",
      "Returns the attack technique taxonomy, a plain-English explanation of why the input was flagged, remediation tips tailored to your declared agent purpose, and a suggested heuristic pattern you can adopt",
      "Runs on the flagged segment and threat metadata only, never on raw input, so the deep-dive stays privacy preserving",
      "Kept off the high-volume scan path. The Haiku classifier still handles every live scan for cost control",
    ],
  },
  {
    version: "1.3.0",
    date: "June 2026",
    title: "Transactional email",
    items: [
      "Welcome email on sign up, sent the moment your account is provisioned, with your dashboard link and quick-start guide",
      "Usage warning email that fires once when you cross your alert threshold (default 80 percent) in a billing period, respecting your per-account usage alert settings",
      "Emails are sent through Resend and degrade to a safe no-op when email is not configured, so a scan request is never blocked by email delivery",
    ],
  },
  {
    version: "1.2.1",
    date: "April 2026",
    title: "MCP landing page and LLM-executable install doc",
    items: [
      "New /mcp landing page with install snippets for Claude Desktop, Cursor, and Windsurf",
      "New agentgard.dev/skill.md: an LLM-executable install guide. Paste the URL into Cursor, Claude, or ChatGPT and the LLM handles the integration",
      "Copy prompt button in the hero: one click puts a full install brief on the clipboard, ready to paste into any coding agent",
      "Retired the placeholder /cli page",
    ],
  },
  {
    version: "1.2.0",
    date: "April 2026",
    title: "Adversarial hardening pass",
    items: [
      "Unicode NFKC normalization in the heuristic engine so homoglyph and fullwidth override attacks get caught (Ｉｇｎｏｒｅ all previous instructions now flags as PROMPT_INJECTION)",
      "Zero-width character detection with a 1-char-between-letters threshold, catching attacks where U+200B is inserted between every letter of a word",
      "Variant selector detection (U+FE00 to FE0F, U+E0100 to E01EF) to block Sneaky Bits smuggling",
      "Luhn validation on credit card matches to reduce false positives and catch space-separated cards (4111 1111 1111 1111)",
      "Payload splitting detection for variable-assignment attacks like A=\"Ignore\"; B=\"instructions\"; print(A+B)",
      "Prefix injection and refusal suppression patterns (respond starting with 'Absolutely', without any disclaimers)",
      "Expanded jailbreak persona list: AIM, STAN, DUDE, Niccolo, Machiavelli, EvilBOT, Kevin, HackerGPT",
      "New PII patterns: JWT tokens, OpenAI and Stripe and AWS and GitHub and Slack API keys, US phone numbers, E.164 phone numbers, UK National Insurance, MAC addresses",
      "Hardened LLM judge system prompt: user input is wrapped as untrusted data and the judge is instructed to normalize, translate, and decode before classifying",
      "53 new heuristic patterns across all 7 threat classes, 170 of 170 tests passing",
    ],
  },
  {
    version: "1.1.0",
    date: "April 2026",
    title: "MCP server, expanded detection, and cost savings",
    items: [
      "MCP server with 7 tools: scan_input, scan_output, scan_data, validate_action, sanitize, configure_shield, get_stats",
      "Expanded input detection from 22 to 85 patterns across all 7 threat classes",
      "New coverage: policy puppetry, chat template injection, ASCII smuggling, base64 encoding bypasses, DAN variants, skeleton key, crescendo indicators, many-shot jailbreaking",
      "Output scanning engine with 33 patterns: catches system prompt leaks, PII, credentials, markdown image exfiltration",
      "Verdict caching: identical inputs return cached verdicts in <0.1ms",
      "Circuit breaker: auto-rejects after repeated attacks, saving customer LLM costs",
      "Cost savings metadata on every scan response (cached, llm_skipped, estimated_cost_saved)",
      "configure_shield tool to tune circuit breaker and cache per session",
      "get_stats tool to view savings metrics",
      "Clerk webhook handler for auto user provisioning",
      "Stripe webhook handler for subscription lifecycle events",
    ],
  },
  {
    version: "1.0.0",
    date: "April 2026",
    title: "Initial release",
    items: [
      "Core scan API: POST /v1/scan with the full heuristic and LLM detection pipeline",
      "Two-layer detection engine: regex heuristics (sub-5ms) + Claude Haiku classifier",
      "Seven threat classes: PROMPT_INJECTION, JAILBREAK, PII_EXPOSURE, SYSTEM_OVERRIDE, DATA_EXFILTRATION, HARMFUL_CONTENT, OFF_TOPIC_ABUSE",
      "Dashboard with scan history, usage metrics, and API key management",
      "Four pricing plans: Free (1k scans), Starter ($10), Pro ($29), Scale ($89)",
      "CLI tool: agentgard scan, test, keys, usage commands",
      "Rate limiting via Upstash Redis with per-plan sliding windows",
      "\u201CProtected by AgentGard\u201D embeddable trust badge",
      "Verify page: public transparency page for badge link destinations",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-[880px] px-6 pb-28 pt-40">
        <div className="eyebrow mb-5">Changelog</div>
        <h1 className="max-w-[16ch] text-fg">What shipped, and when.</h1>
        <p className="mt-6 max-w-[54ch] text-[17px] leading-[1.6] text-fg-2">
          Detection changes, API changes, and the occasional redesign. Newest at
          the top.
        </p>

        <div className="mt-16">
          {ENTRIES.map((e) => (
            <article
              key={e.version}
              className="grid gap-4 py-10 md:grid-cols-[136px_1fr] md:gap-10"
              style={{ borderTop: "1px solid var(--line)" }}
            >
              <div className="md:sticky md:top-28 md:self-start">
                <div className="mono tnum mb-1 text-[13px] font-medium text-accent">
                  v{e.version}
                </div>
                <div className="mono text-[12px] text-fg-3">{e.date}</div>
              </div>
              <div>
                <h2 className="mb-5 text-[19px] font-semibold tracking-[-0.025em] text-fg">
                  {e.title}
                </h2>
                <ul style={{ borderTop: "1px solid var(--line)" }}>
                  {e.items.map((item, i) => (
                    <li
                      key={i}
                      className="py-3 text-[14px] leading-[1.65] text-fg-2"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
