"use client";

type Variant = "safe" | "flagged" | "FREE" | "STARTER" | "PRO" | "SCALE" | "LIVE" | "TEST";

const styles: Record<Variant, string> = {
  safe: "bg-emerald-100 text-emerald-800",
  flagged: "bg-red-100 text-red-800",
  FREE: "bg-gray-100 text-gray-700",
  STARTER: "bg-blue-100 text-blue-700",
  PRO: "bg-orange-100 text-orange-700",
  SCALE: "bg-amber-100 text-amber-700",
  LIVE: "bg-emerald-100 text-emerald-800",
  TEST: "bg-yellow-100 text-yellow-800",
};

export function Badge({ variant, children }: { variant: Variant; children?: React.ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]}`}
    >
      {children ?? variant}
    </span>
  );
}
