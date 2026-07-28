import Link from "next/link";
import { POSTS } from "@/content/posts";
import { Icon } from "@/components/Icon";

export const metadata = {
  title: "Writing | AgentGard",
  description:
    "Notes on tool poisoning, indirect prompt injection, and where a security check belongs in an agent pipeline.",
};

export default function BlogIndex() {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-[1180px] px-6 pb-14 pt-40 lg:px-10">
        <div className="eyebrow mb-5">Writing</div>
        <h1 className="max-w-[16ch] text-fg">Notes from building the scanner.</h1>
        <p className="mt-6 max-w-[58ch] text-[17px] leading-[1.6] text-fg-2">
          Attacks we have had to catch, integration patterns that hold up in
          production, and the occasional argument about where a security check
          belongs.
        </p>
      </div>

      <div className="mx-auto max-w-[1180px] px-6 pb-28 lg:px-10">
        <div style={{ borderTop: "1px solid var(--line)" }}>
          {POSTS.map((p) => (
            <Link
              key={p.slug}
              href={`/blog/${p.slug}`}
              className="grid gap-3 py-8 md:grid-cols-[150px_1fr] md:gap-10"
              style={{ borderBottom: "1px solid var(--line)" }}
            >
              <time
                dateTime={p.isoDate}
                className="mono tnum pt-1 text-[12px] tracking-[0.02em] text-fg-3"
              >
                {p.date}
              </time>
              <div>
                <h2 className="text-[21px] font-semibold leading-[1.25] tracking-[-0.025em] text-fg">
                  {p.title}
                </h2>
                <p className="mt-2 max-w-[68ch] text-[15px] leading-[1.65] text-fg-2">
                  {p.dek}
                </p>
                <span className="mt-3 inline-flex items-center gap-2 text-[13px] text-fg-3">
                  {p.readMinutes} minute read
                  <Icon name="arrowRight" size={13} />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
