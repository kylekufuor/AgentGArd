"use client";

import { useEffect } from "react";

export default function SignUpRedirect() {
  useEffect(() => {
    window.location.href =
      "https://app.agentgard.dev/signup" + window.location.search;
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="skeleton h-[10px] w-[180px]" />
        <p className="text-[14px] text-fg-3">Taking you to app.agentgard.dev</p>
      </div>
    </div>
  );
}
