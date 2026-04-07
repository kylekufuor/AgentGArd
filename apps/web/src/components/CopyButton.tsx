"use client";

import { useState, useCallback } from "react";

export function CopyButton({ text, className = "" }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const copy = useCallback(() => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [text]);

  return (
    <button
      onClick={copy}
      className={`text-xs px-2 py-1 rounded transition-colors ${
        copied
          ? "text-emerald-400 bg-emerald-400/10"
          : "text-gray-400 hover:text-white hover:bg-white/10"
      } ${className}`}
    >
      {copied ? "Copied!" : "Copy"}
    </button>
  );
}
