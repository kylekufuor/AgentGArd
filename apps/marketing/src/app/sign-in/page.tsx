"use client";

import { useEffect } from "react";

export default function SignInRedirect() {
  useEffect(() => {
    window.location.href = "https://app.agentgard.dev/login";
  }, []);

  return (
    <div className="bg-[#111] min-h-screen flex items-center justify-center">
      <p className="text-[#888] text-sm">Redirecting to app.agentgard.dev&hellip;</p>
    </div>
  );
}
