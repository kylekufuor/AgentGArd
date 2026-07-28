"use client";

import { useCallback, useState } from "react";
import { Icon } from "@/components/Icon";

type CopyState = "idle" | "copying" | "done" | "failed";

export function CodeBlock({
  code,
  language,
  className = "",
}: {
  code: string;
  language: string;
  className?: string;
}) {
  const [state, setState] = useState<CopyState>("idle");

  const copy = useCallback(async () => {
    setState("copying");
    try {
      await navigator.clipboard.writeText(code);
      setState("done");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState("idle"), 2000);
  }, [code]);

  const label =
    state === "done" ? "Copied" : state === "failed" ? "Copy failed" : "Copy";

  return (
    <div
      className={`overflow-hidden rounded-[var(--r-md)] ${className}`}
      style={{ background: "var(--ink-950)", border: "1px solid var(--line)" }}
    >
      <div
        className="flex items-center justify-between px-4 py-2.5"
        style={{ borderBottom: "1px solid var(--line)" }}
      >
        <span className="mono text-[11px] uppercase tracking-[0.12em] text-fg-3">
          {language}
        </span>
        <button
          onClick={copy}
          disabled={state === "copying"}
          data-loading={state === "copying"}
          className="btn btn--sm"
          style={{
            padding: "0.3rem 0.6rem",
            color: state === "done" ? "var(--safe-fg)" : "var(--fg-3)",
            background: state === "done" ? "rgba(95,208,138,0.09)" : "transparent",
            border: "1px solid transparent",
          }}
        >
          <Icon name={state === "done" ? "check" : "copy"} size={13} />
          {label}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 text-[13px] leading-[1.75]">
        <code className="mono whitespace-pre text-fg-2">{code}</code>
      </pre>
    </div>
  );
}
