import Link from "next/link";
import { notFound } from "next/navigation";
import { getPost, POSTS } from "@/content/posts";
import { Icon } from "@/components/Icon";

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return { title: `${post.title} | AgentGard`, description: post.dek };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  return (
    <div className="min-h-screen">
      <article className="mx-auto max-w-[720px] px-6 pb-28 pt-40">
        <Link href="/blog" className="navlink inline-flex items-center gap-2 text-[13px]">
          <Icon name="arrowRight" size={13} style={{ transform: "rotate(180deg)" }} />
          All writing
        </Link>

        <h1 className="mt-6 text-[34px] font-semibold leading-[1.12] tracking-[-0.032em] text-fg md:text-[40px]">
          {post.title}
        </h1>
        <p className="mt-5 text-[18px] leading-[1.6] text-fg-2">{post.dek}</p>

        <div
          className="mono mt-7 flex flex-wrap items-center gap-x-4 gap-y-1 border-t pt-5 text-[12px] tracking-[0.02em] text-fg-3"
          style={{ borderTopColor: "var(--line)" }}
        >
          <time dateTime={post.isoDate}>{post.date}</time>
          <span>{post.readMinutes} minute read</span>
        </div>

        <div className="mt-10">
          {post.body.map((block, i) => {
            if (block.type === "h2") {
              return (
                <h2
                  key={i}
                  className="mb-4 mt-12 text-[21px] font-semibold tracking-[-0.025em] text-fg"
                >
                  {block.text}
                </h2>
              );
            }
            if (block.type === "p") {
              return (
                <p key={i} className="mb-5 text-[16px] leading-[1.8] text-fg-2">
                  {block.text}
                </p>
              );
            }
            if (block.type === "list") {
              return (
                <ul key={i} className="mb-6" style={{ borderTop: "1px solid var(--line)" }}>
                  {block.items.map((item) => (
                    <li
                      key={item}
                      className="py-3 text-[16px] leading-[1.7] text-fg-2"
                      style={{ borderBottom: "1px solid var(--line)" }}
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              );
            }
            return (
              <div
                key={i}
                className="my-7 overflow-hidden rounded-[var(--r-md)]"
                style={{ background: "var(--ink-950)", border: "1px solid var(--line)" }}
              >
                <div
                  className="mono px-4 py-2 text-[11px] uppercase tracking-[0.12em] text-fg-3"
                  style={{ borderBottom: "1px solid var(--line)" }}
                >
                  {block.lang}
                </div>
                <pre className="overflow-x-auto p-4 text-[13px] leading-[1.8]">
                  <code className="mono whitespace-pre text-fg-2">{block.code}</code>
                </pre>
              </div>
            );
          })}
        </div>

        <div
          className="mt-16 border-t pt-8"
          style={{ borderTopColor: "var(--line)" }}
        >
          <p className="mb-6 max-w-[52ch] text-[16px] leading-[1.7] text-fg-2">
            AgentGard scans user input, tool definitions, and tool output through
            one endpoint. The free plan covers 1,000 scans a month.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href="/sign-up" className="btn btn--primary">
              Get an API key
            </Link>
            <Link href="/docs/scan" className="btn btn--ghost">
              API reference
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
