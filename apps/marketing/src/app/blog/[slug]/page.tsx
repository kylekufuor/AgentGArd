import Link from "next/link";

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const title = slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="bg-[#111] pt-32 pb-28">
      <article className="max-w-2xl mx-auto px-6">
        <Link href="/blog" className="text-[13px] text-[#888] hover:text-[#F6821F] transition-colors">&larr; Back to blog</Link>
        <h1 className="text-3xl md:text-4xl font-bold text-white mt-6 mb-4 tracking-tight leading-tight">{title}</h1>
        <div className="text-[13px] text-[#888] mb-8">AgentGard Team &middot; 2026</div>
        <div className="bg-[#1a1a1a] rounded-2xl border border-[#2a2a2a] p-8 md:p-12">
          <p className="text-white leading-relaxed">
            This blog post is a placeholder. Full content for &ldquo;{title}&rdquo; will be published here.
          </p>
        </div>
      </article>
    </div>
  );
}
