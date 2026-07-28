export default function TermsPage() {
  return (
    <div className="min-h-screen">
      <article className="mx-auto max-w-[720px] px-6 pb-28 pt-40">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-fg">Terms of Service</h1>
        <p className="mono mt-3 mb-10 text-[12px] tracking-[0.02em] text-fg-3">Effective date: April 1, 2026</p>

        <div className="space-y-7 text-[15px] leading-[1.75] text-fg-2" style={{ borderTop: "1px solid var(--line)", paddingTop: 32 }}>
          <p>These Terms of Service govern your use of AgentGard, operated by Kufgroup LLC (&ldquo;we&rdquo;, &ldquo;us&rdquo;, &ldquo;our&rdquo;). By using AgentGard, you agree to these terms.</p>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">1. The Service</h2><p>AgentGard provides a prompt injection and safety scanning API for AI agents. You send user inputs to our API; we return a verdict indicating whether the input is safe or flagged.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">2. API Keys</h2><p>You are responsible for keeping your API keys secure. Do not share keys or commit them to public repositories. Notify us immediately at security@agentgard.dev if you believe a key has been compromised.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">3. Acceptable Use</h2><p>You may not use AgentGard to: scan inputs for the purpose of evading detection; probe or test our detection systems for vulnerabilities; resell API access without a commercial agreement; or violate any applicable law or regulation.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">4. Data Processing</h2><p>We process the inputs you send to our API solely to return a scan verdict. In production mode, we store only a hash of each input (not the raw text) plus the verdict. We do not use your data to train models. See our Privacy Policy for full details.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">5. Billing</h2><p>Paid plans are billed monthly or annually via Stripe. Overages above your included scan quota are billed at the overage rate for your plan at the end of each billing period. All charges are non-refundable except as required by law.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">6. Uptime</h2><p>We target 99.9% API uptime on Pro and Scale plans. Scheduled maintenance will be announced at least 24 hours in advance via our status page at status.agentgard.dev.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">7. Limitation of Liability</h2><p>AgentGard is provided &ldquo;as is.&rdquo; We are not liable for any damages arising from your use of the service, including any missed detections. Security scanning is probabilistic. No tool catches 100% of attacks.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">8. Changes to Terms</h2><p>We may update these terms. We&apos;ll notify you via email at least 14 days before material changes take effect.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">9. Contact</h2><p>Kufgroup LLC<br />Dallas, Texas, USA<br />legal@agentgard.dev</p></div>
        </div>
      </article>
    </div>
  );
}
