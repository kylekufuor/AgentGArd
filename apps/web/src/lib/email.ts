import { Resend } from "resend";

/**
 * Transactional email for the AgentGard dashboard.
 *
 * Gated on RESEND_API_KEY. When the key is absent every function is a no-op
 * that returns { sent: false } and never throws, so email delivery can never
 * break the Clerk webhook or any request path. Treat all calls as
 * fire-and-forget.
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

export interface WelcomeParams {
  to: string;
  name?: string | null;
}

/**
 * Sent once when a new user is provisioned (Clerk user.created). Transactional,
 * not marketing — sent regardless of marketing-email preference.
 */
export async function sendWelcomeEmail(
  params: WelcomeParams,
): Promise<SendResult> {
  const resend = getClient();
  if (!resend) return { sent: false };

  const { to, name } = params;
  const greeting = name ? `Hi ${name},` : "Welcome,";

  const html = shell(
    "Your agent is ready to be protected",
    `<p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#444444;">${greeting}</p>
     <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#444444;">
       Welcome to AgentGard. Your account is live and a default API key is already
       waiting in your dashboard. Add one <code style="background:#F5F5F0;padding:1px 5px;border-radius:4px;">POST /v1/scan</code>
       call before your agent runs and we'll return a verdict: safe or flagged,
       with the threat type and the exact flagged segment.
     </p>
     <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#444444;">
       Your Free plan includes 1,000 scans per month. No credit card required.
     </p>
     <p style="margin:0 0 22px;">${button(`${DASHBOARD_URL}/dashboard`, "Open your dashboard")}</p>
     <p style="margin:0;font-size:13px;line-height:1.6;color:#888888;">
       New to the API? The quick-start guide is at
       <a href="${DASHBOARD_URL}/dashboard/docs" style="color:${ORANGE};">${DASHBOARD_URL.replace(/^https?:\/\//, "")}/dashboard/docs</a>.
     </p>`,
  );

  const text = `${greeting}

Welcome to AgentGard. Your account is live and a default API key is already waiting in your dashboard. Add one POST /v1/scan call before your agent runs and we'll return a verdict: safe or flagged, with the threat type and the exact flagged segment.

Your Free plan includes 1,000 scans per month. No credit card required.

Open your dashboard: ${DASHBOARD_URL}/dashboard
Quick-start guide: ${DASHBOARD_URL}/dashboard/docs

— AgentGard`;

  try {
    await resend.emails.send({
      from: FROM,
      to,
      subject: "Welcome to AgentGard",
      html,
      text,
    });
    return { sent: true };
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "unknown" };
  }
}
