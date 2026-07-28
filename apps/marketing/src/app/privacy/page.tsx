export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <article className="mx-auto max-w-[720px] px-6 pb-28 pt-40">
        <h1 className="text-[32px] font-semibold tracking-[-0.03em] text-fg">Privacy Policy</h1>
        <p className="mono mt-3 mb-10 text-[12px] tracking-[0.02em] text-fg-3">Effective date: April 1, 2026</p>

        <div className="space-y-7 text-[15px] leading-[1.75] text-fg-2" style={{ borderTop: "1px solid var(--line)", paddingTop: 32 }}>
          <p>This Privacy Policy describes how Kufgroup LLC (&ldquo;AgentGard&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) collects, uses, and protects information when you use AgentGard (agentgard.dev).</p>

          <div>
            <h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">1. Information We Collect</h2>
            <p className="mb-2"><strong className="font-semibold text-fg">Account information:</strong> When you sign up, we collect your name, email address, and password (hashed).</p>
            <p className="mb-2"><strong className="font-semibold text-fg">Scan data:</strong> When you call our API, we receive the input you send. In production mode, we store only a SHA-256 hash of the input and the scan verdict, never the raw text. In development/test mode, raw inputs may be logged temporarily for debugging.</p>
            <p className="mb-2"><strong className="font-semibold text-fg">Usage data:</strong> We collect metadata about API calls: timestamp, scan verdict, latency, threat types flagged, and which API key was used.</p>
            <p><strong className="font-semibold text-fg">Payment data:</strong> Billing is handled by Stripe. We do not store credit card numbers.</p>
          </div>

          <div>
            <h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">2. How We Use Your Information</h2>
            <ul className="list-inside list-disc space-y-1.5 text-[14px] text-fg-2">
              <li>To provide the scan verdict service</li>
              <li>To enforce quota limits and calculate billing</li>
              <li>To display scan history and analytics in your dashboard</li>
              <li>To send transactional emails (receipts, quota alerts)</li>
              <li>To improve detection accuracy (using anonymized, aggregated pattern data only, never your raw inputs)</li>
            </ul>
          </div>

          <div>
            <h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">3. What We Do Not Do</h2>
            <ul className="list-inside list-disc space-y-1.5 text-[14px] text-fg-2">
              <li>We do not sell your data to third parties</li>
              <li>We do not use your inputs to train AI models</li>
              <li>We do not share your data with advertisers</li>
              <li>We do not retain raw input text beyond the current request in production mode</li>
            </ul>
          </div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">4. Data Retention</h2><p>Scan verdicts and metadata: retained for 90 days on Free plans, 12 months on paid plans, then deleted. Account data: retained until you delete your account.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">5. Your Rights</h2><p>You may request deletion of your account and associated data at any time by emailing privacy@agentgard.dev. We will process deletion requests within 30 days.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">6. Security</h2><p>API keys are stored as SHA-256 hashes. All API traffic is encrypted via TLS 1.3. We do not store raw API keys after creation.</p></div>

          <div><h2 className="mb-2 text-[16px] font-semibold tracking-[-0.02em] text-fg">7. Contact</h2><p>privacy@agentgard.dev<br />Kufgroup LLC, Dallas, Texas, USA</p></div>
        </div>
      </article>
    </div>
  );
}
