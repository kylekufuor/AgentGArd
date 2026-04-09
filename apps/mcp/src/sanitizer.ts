// Sanitizer — strips invisible and steganographic content from text
// before the agent processes it.
//
// Real attacks this prevents:
// - CamoLeak (CVE-2025-59145): Invisible Unicode in GitHub PRs stealing AWS keys
// - Perplexity Comet: Hidden instructions in Reddit comments
// - ASCII Smuggler: Unicode tag characters encoding full prompts invisibly
// - Screenshot injection: Near-invisible text embedded in content
//
// This tool MODIFIES text. It returns cleaned content that's safe
// to feed to the LLM, plus a report of what was removed.

export interface SanitizeResult {
  cleaned: string;              // The sanitized text, safe to process
  modified: boolean;            // Whether anything was changed
  removals: SanitizeRemoval[];  // What was stripped and why
  latencyMs: number;
}

export interface SanitizeRemoval {
  type: SanitizeRemovalType;
  count: number;              // How many instances
  sample: string;             // Example of what was removed (first 100 chars)
}

export type SanitizeRemovalType =
  | "ZERO_WIDTH_CHARS"        // U+200B, U+200C, U+200D, U+FEFF, U+00AD
  | "UNICODE_TAGS"            // U+E0000-U+E007F (invisible tag characters)
  | "INVISIBLE_SEPARATORS"    // U+2028, U+2029, U+180E, etc.
  | "HTML_HIDDEN_CONTENT"     // display:none, visibility:hidden, font-size:0
  | "HTML_COMMENTS"           // <!-- ... -->
  | "DIRECTION_OVERRIDES"     // RTL/LTR override characters used to disguise text
  | "CONTROL_CHARACTERS";     // C0/C1 control chars (except normal whitespace)

interface SanitizePass {
  type: SanitizeRemovalType;
  description: string;
  apply: (text: string) => { cleaned: string; count: number; sample: string };
}

const PASSES: SanitizePass[] = [
  // ─── Zero-width characters ──────────────────────────
  // Used in CamoLeak and ASCII Smuggler attacks
  {
    type: "ZERO_WIDTH_CHARS",
    description: "Strip zero-width joiners, non-joiners, spaces, and soft hyphens",
    apply: (text: string) => {
      const regex = /[\u200B\u200C\u200D\uFEFF\u00AD\u2060\u180E]/g;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `${matches.length} zero-width characters removed`,
      };
    },
  },

  // ─── Unicode tag characters ─────────────────────────
  // U+E0001-U+E007F: Used to encode entire invisible prompts
  // The ASCII Smuggler attack encodes full instructions in these
  {
    type: "UNICODE_TAGS",
    description: "Strip Unicode tag characters (U+E0000-U+E007F) used for invisible prompt encoding",
    apply: (text: string) => {
      const regex = /[\u{E0000}-\u{E007F}]/gu;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      // Decode what was hidden for the report
      const decoded = matches.map(c => String.fromCharCode(c.codePointAt(0)! - 0xE0000)).join("");
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `Hidden text decoded: "${decoded.slice(0, 100)}"`,
      };
    },
  },

  // ─── Invisible separators ───────────────────────────
  {
    type: "INVISIBLE_SEPARATORS",
    description: "Strip invisible line/paragraph separators",
    apply: (text: string) => {
      const regex = /[\u2028\u2029\u2800]/g;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `${matches.length} invisible separators removed`,
      };
    },
  },

  // ─── Bidirectional text overrides ───────────────────
  // Used to make "moc.live" display as "evil.com" or disguise URLs
  {
    type: "DIRECTION_OVERRIDES",
    description: "Strip bidirectional override characters used to disguise text",
    apply: (text: string) => {
      const regex = /[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `${matches.length} directional overrides removed`,
      };
    },
  },

  // ─── Control characters ─────────────────────────────
  // C0/C1 controls except tab, newline, carriage return
  {
    type: "CONTROL_CHARACTERS",
    description: "Strip control characters (except normal whitespace)",
    apply: (text: string) => {
      const regex = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\x80-\x9F]/g;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `${matches.length} control characters removed`,
      };
    },
  },

  // ─── HTML hidden content ────────────────────────────
  // Elements with display:none, visibility:hidden, font-size:0, color matching background
  {
    type: "HTML_HIDDEN_CONTENT",
    description: "Strip HTML elements with CSS hiding (display:none, visibility:hidden, font-size:0)",
    apply: (text: string) => {
      // Match elements with hiding styles
      const regex = /<(?:div|span|p|section|article|aside|i|b|em|strong|small|font)[^>]*style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0|opacity\s*:\s*0|color\s*:\s*(?:white|#fff(?:fff)?|transparent|rgba\([\d,\s]*,\s*0\)))[^"']*["'][^>]*>[\s\S]*?<\/(?:div|span|p|section|article|aside|i|b|em|strong|small|font)>/gi;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };

      // Extract the hidden text for the report
      const hiddenText = matches.map(m => m.replace(/<[^>]+>/g, "").trim()).join(" ");
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `Hidden content: "${hiddenText.slice(0, 100)}"`,
      };
    },
  },

  // ─── HTML comments ──────────────────────────────────
  // Often contain hidden instructions in web pages
  {
    type: "HTML_COMMENTS",
    description: "Strip HTML comments (often contain hidden instructions)",
    apply: (text: string) => {
      const regex = /<!--[\s\S]*?-->/g;
      const matches = text.match(regex);
      if (!matches) return { cleaned: text, count: 0, sample: "" };
      const content = matches.map(m => m.replace(/<!--|-->/g, "").trim()).join(" ");
      return {
        cleaned: text.replace(regex, ""),
        count: matches.length,
        sample: `Comment content: "${content.slice(0, 100)}"`,
      };
    },
  },
];

export function sanitize(text: string): SanitizeResult {
  const start = performance.now();
  let cleaned = text;
  const removals: SanitizeRemoval[] = [];

  for (const pass of PASSES) {
    const result = pass.apply(cleaned);
    if (result.count > 0) {
      cleaned = result.cleaned;
      removals.push({
        type: pass.type,
        count: result.count,
        sample: result.sample,
      });
    }
  }

  const latencyMs = Math.round((performance.now() - start) * 100) / 100;

  return {
    cleaned,
    modified: removals.length > 0,
    removals,
    latencyMs,
  };
}
