import { Resend } from "resend";

/**
 * Transactional email for the AgentGard API.
 *
 * Every function here is gated on RESEND_API_KEY. If the key is absent the
 * module degrades to a no-op (returns { sent: false }) and never throws, so
 * email failures can never break a scan request. Callers should treat all of
 * these as fire-and-forget.
 */

const FROM = process.env.RESEND_FROM ?? "AgentGard <noreply@agentgard.dev>";
const DASHBOARD_URL =
  process.env.NEXT_PUBLIC_APP_URL ?? "https://app.agentgard.dev";

let client: Resend | null | undefined;

function getClient(): Resend | null {
  if (client === undefined) {
    const key = process.env.RESEND_API_KEY;
    client = key ? new Resend(key) : null;
  }
  return client;
}

export function isEmailEnabled(): boolean {
  return Boolean(process.env.RESEND_API_KEY);
}

interface SendResult {
  sent: boolean;
  error?: string;
}

const ORANGE = "#F6821F";

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html>
  <body style="margin:0;background:#FAFAF8;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #EBEBEB;border-radius:12px;overflow:hidden;">
          <tr><td style="padding:24px 28px;border-bottom:1px solid #EBEBEB;">
            <span style="font-weight:700;font-size:18px;color:#111111;">AgentGard</span>
          </td></tr>
          <tr><td style="padding:28px;">
            <h1 style="margin:0 0 16px;font-size:20px;font-weight:700;color:#111111;">${title}</h1>
            ${bodyHtml}
          </td></tr>
          <tr><td style="padding:20px 28px;border-top:1px solid #EBEBEB;color:#888888;font-size:12px;">
            AgentGard &middot; Protect your AI agent with one API call &middot;
            <a href="https://agentgard.dev" style="color:#888888;">agentgard.dev</a>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background:${ORANGE};color:#FFFFFF;text-decoration:none;font-weight:600;padding:11px 20px;border-radius:8px;font-size:14px;">${label}</a>`;
}

export interface QuotaWarningParams {
  to: string;
  name?: string | null;
  plan: string;
  scansUsed: number;
  scansLimit: number;
  thresholdPercent: number;
}

/**
 * Sent once, the moment a user's usage crosses their configured warning
 * threshold (default 80%) within a billing period. Idempotency is the caller's
 * responsibility — fire only on the exact crossing.
 */
export async function sendQuotaWarningEmail(
  params: QuotaWarningParams,
): Promise<SendResult> {
  const resend = getClient();
  if (!resend) return { sent: false };

  const { to, name, plan, scansUsed, scansLimit, thresholdPercent } = params;
  const greeting = name ? `Hi ${name},` : "Hi there,";
  const pct = Math.round((scansUsed / scansLimit) * 100);
  const remaining = Math.max(scansLimit - scansUsed, 0);

  const html = shell(
    `You've used ${pct}% of your scans`,
    `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#444444;">${greeting}</p>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#444444;">
       You've used <strong>${scansUsed.toLocaleString()}</strong> of your
       <strong>${scansLimit.toLocaleString()}</strong> ${plan} plan scans this period
       (${remaining.toLocaleString()} remaining). This is a heads-up at your
       ${thresholdPercent}% threshold.
     </p>
     <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#444444;">
       ${
         plan === "FREE"
           ? "Free accounts stop scanning at the limit. Upgrade to keep your agent protected without interruption."
           : "You can keep scanning past your included quota at your plan's overage rate, or upgrade for a higher allowance."
       }
     </p>
     <p style="margin:0;">${button(`${DASHBOARD_URL}/dashboard/billing`, "Review usage and plans")}</p>`,
  );

  const text = `${greeting}

You've used ${scansUsed.toLocaleString()} of your ${scansLimit.toLocaleString()} ${plan} plan scans this period (${remaining.toLocaleString()} remaining). This is a heads-up at your ${thresholdPercent}% threshold.

Review usage and plans: ${DASHBOARD_URL}/dashboard/billing

— AgentGard`;

  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: `You've used ${pct}% of your AgentGard scans`,
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "unknown" };
  }
}
