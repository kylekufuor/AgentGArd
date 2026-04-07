"use client";

import { useState, useCallback } from "react";

export function CodeBlock({ code, language, className = "" }: { code: string; language: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(() => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  return (
    <div className={`relative group rounded-xl bg-[#0a0a0a] border border-white/[0.06] overflow-hidden ${className}`}>
      <div className="flex items-center justify-between px-5 py-2.5 border-b border-white/[0.06]">
        <span className="text-[11px] text-[#666] font-mono uppercase tracking-wider">{language}</span>
        <button
          onClick={copy}
          className={`text-[11px] px-2.5 py-1 rounded-md transition-all ${
            copied ? "text-emerald-400 bg-emerald-400/10" : "text-[#555] hover:text-white hover:bg-white/[0.06]"
          }`}
        >
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
      <pre className="p-5 overflow-x-auto text-[13px] leading-[1.7]">
        <code className="text-[#ccc] font-mono whitespace-pre">{code}</code>
      </pre>
    </div>
  );
}
