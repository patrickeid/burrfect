import { formatCad } from '@/i18n';
import { getInteracEmail } from '@/lib/db';

const BREVO_API_URL = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_SENDER_EMAIL = 'hello@burrfect.ca';
const DEFAULT_SENDER_NAME = 'BurrFect Coffee Roasters';

const GRIND_LABELS: Record<string, string> = {
  'whole-bean': 'Whole Bean',
  espresso: 'Espresso',
  pourover: 'Pour-Over / V60',
  drip: 'Drip',
  'french-press': 'French Press',
};

const FREQ_LABELS: Record<string, string> = {
  monthly: 'Monthly',
  biweekly: 'Every 2 Weeks',
  weekly: 'Weekly',
};

export interface EmailOrderItem {
  productName: string;
  bagSize: string;
  grindType: string;
  purchaseType: string;
  frequency?: string | null;
  quantity: number;
  lineTotalCents: number;
}

export interface OrderConfirmationEmailInput {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  fulfillmentMethod: 'pickup' | 'shipping';
  shippingAddress?: string;
  pickupNote?: string;
  paymentMethod: 'etransfer' | 'card';
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  items: EmailOrderItem[];
}

export interface EtransferPaidEmailInput {
  orderNumber: string;
  customerEmail: string;
  customerName: string;
  fulfillmentMethod: 'pickup' | 'shipping';
  shippingAddress?: string;
  pickupNote?: string;
  totalCents: number;
  items: EmailOrderItem[];
}

export interface EmailSendResult {
  ok: boolean;
  skipped?: boolean;
  messageId?: string;
  error?: string;
}

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBrevoApiKey(): string {
  return (process.env.BREVO_API_KEY || import.meta.env?.BREVO_API_KEY || '').trim();
}

function getSenderConfig(): { email: string; name: string } {
  const email = (
    process.env.BREVO_SENDER_EMAIL ||
    import.meta.env?.BREVO_SENDER_EMAIL ||
    DEFAULT_SENDER_EMAIL
  ).trim();
  const name = (
    process.env.BREVO_SENDER_NAME ||
    import.meta.env?.BREVO_SENDER_NAME ||
    DEFAULT_SENDER_NAME
  ).trim();
  return { email: email || DEFAULT_SENDER_EMAIL, name: name || DEFAULT_SENDER_NAME };
}

function getSiteUrl(): string {
  return (
    process.env.PUBLIC_SITE_URL ||
    import.meta.env?.PUBLIC_SITE_URL ||
    'https://www.burrfect.ca'
  )
    .trim()
    .replace(/\/+$/, '');
}

function renderEmailShell(params: {
  preheader: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  heading: string;
  introHtml: string;
  bodyHtml: string;
}): string {
  const siteUrl = getSiteUrl();
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(params.heading)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#F2EADF;color:#1B1511;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(params.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F2EADF;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#FAF6EF;border:1px solid #E5DBCD;border-radius:14px;overflow:hidden;">
            <!-- Dark Espresso Header -->
            <tr>
              <td style="background-color:#17120E;padding:26px 28px 22px;border-bottom:4px solid #9E532E;">
                <div style="font-family:Georgia,'Times New Roman',serif;font-size:24px;font-weight:700;letter-spacing:0.04em;color:#FAF6EF;line-height:1.2;">
                  BURRFECT
                </div>
                <div style="font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#E09C6D;margin-top:4px;">
                  SMALL-BATCH SPECIALTY COFFEE ROASTERS &middot; CANADA
                </div>
              </td>
            </tr>

            <!-- Main Content Card -->
            <tr>
              <td style="padding:28px 28px 24px;">
                <div style="display:inline-block;padding:5px 12px;border-radius:999px;background-color:${params.badgeBg};color:${params.badgeColor};font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;margin-bottom:14px;">
                  ${escapeHtml(params.badgeText)}
                </div>

                <h1 style="margin:0 0 10px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.25;color:#17120E;font-weight:600;">
                  ${escapeHtml(params.heading)}
                </h1>

                <div style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#4B4037;">
                  ${params.introHtml}
                </div>

                ${params.bodyHtml}

                <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-top:24px;">
                  <tr>
                    <td style="border-radius:999px;background-color:#9E532E;">
                      <a href="${escapeHtml(siteUrl)}/account" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">
                        View Your Account &amp; Orders &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="background-color:#17120E;padding:18px 28px;text-align:center;">
                <div style="font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#E6D9C8;">
                  SMALL-BATCH SINGLE ORIGIN ROASTED IN CANADA &nbsp;|&nbsp; BURRFECT.CA
                </div>
                <div style="font-size:12px;color:#B7A99A;margin-top:6px;">
                  Questions about your roast or pickup? Reply to <a href="mailto:hello@burrfect.ca" style="color:#E09C6D;text-decoration:underline;">hello@burrfect.ca</a>
                </div>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderItemsTableHtml(items: EmailOrderItem[]): string {
  const rows = items
    .map((item) => {
      const grind = GRIND_LABELS[item.grindType] ?? item.grindType;
      const subSuffix =
        item.purchaseType === 'subscription'
          ? ` &middot; ${FREQ_LABELS[item.frequency ?? 'monthly'] ?? 'Monthly'} Sub`
          : '';
      return `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #EAE0D2;font-size:14px;color:#1B1511;vertical-align:top;">
            <strong style="color:#17120E;">${item.quantity}&times; ${escapeHtml(item.productName)}</strong>
            <div style="font-size:12px;color:#6A5D52;margin-top:2px;">
              ${escapeHtml(item.bagSize)} &middot; ${escapeHtml(grind)}${subSuffix}
            </div>
          </td>
          <td align="right" style="padding:10px 0 10px 12px;border-bottom:1px solid #EAE0D2;font-size:14px;font-weight:700;color:#17120E;white-space:nowrap;vertical-align:top;">
            ${escapeHtml(formatCad(item.lineTotalCents))}
          </td>
        </tr>`;
    })
    .join('');

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E5DBCD;">${rows}</table>`;
}

function renderItemsText(items: EmailOrderItem[]): string {
  return items
    .map((item) => {
      const grind = GRIND_LABELS[item.grindType] ?? item.grindType;
      const subSuffix =
        item.purchaseType === 'subscription'
          ? ` (${FREQ_LABELS[item.frequency ?? 'monthly'] ?? 'Monthly'} Sub)`
          : '';
      return `- ${item.quantity}x ${item.productName} — ${item.bagSize}, ${grind}${subSuffix}: ${formatCad(item.lineTotalCents)}`;
    })
    .join('\n');
}

async function sendViaBrevo(payload: {
  to: Array<{ email: string; name?: string }>;
  bcc?: Array<{ email: string; name?: string }>;
  subject: string;
  htmlContent: string;
  textContent: string;
}): Promise<EmailSendResult> {
  const apiKey = getBrevoApiKey();
  if (!apiKey) {
    console.warn(
      `[BurrFect Email] BREVO_API_KEY is not set; skipping transactional email "${payload.subject}" to ${payload.to.map((r) => r.email).join(', ')}.`
    );
    return { ok: false, skipped: true };
  }

  const sender = getSenderConfig();
  const body: Record<string, unknown> = {
    sender: { name: sender.name, email: sender.email },
    replyTo: { name: sender.name, email: sender.email },
    to: payload.to,
    subject: payload.subject,
    htmlContent: payload.htmlContent,
    textContent: payload.textContent,
  };

  if (payload.bcc && payload.bcc.length > 0) {
    body.bcc = payload.bcc;
  }

  try {
    const resp = await fetch(BREVO_API_URL, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    if (!resp.ok) {
      const errText = await resp.text().catch(() => '');
      console.error(`[BurrFect Email] Brevo API error (${resp.status}):`, errText);
      return { ok: false, error: `Brevo API returned ${resp.status}` };
    }

    const data = (await resp.json().catch(() => ({}))) as { messageId?: string };
    return { ok: true, messageId: data.messageId };
  } catch (err) {
    console.error('[BurrFect Email] Failed to send email via Brevo:', err);
    return { ok: false, error: 'Network error sending email' };
  }
}

export async function sendOrderConfirmationEmail(
  input: OrderConfirmationEmailInput
): Promise<EmailSendResult> {
  const interacEmail = getInteracEmail();
  const ownerBccEmail = DEFAULT_SENDER_EMAIL;
  const isEtransfer = input.paymentMethod === 'etransfer';
  const isPickup = input.fulfillmentMethod === 'pickup';
  const firstName = (input.customerName || 'Coffee Lover').split(/\s+/)[0];

  const etransferBlockHtml = isEtransfer
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FDF6E9;border:1.5px solid #9E532E;border-radius:10px;margin:0 0 18px;">
        <tr>
          <td style="padding:16px 18px;">
            <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9E532E;margin-bottom:8px;">
              Action Required &middot; Interac e-Transfer Instructions
            </div>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #EAE0D2;border-radius:8px;">
              <tr>
                <td style="padding:10px 14px;font-size:13px;color:#5C5046;border-bottom:1px solid #F0E7DB;">Recipient Email</td>
                <td align="right" style="padding:10px 14px;font-size:14px;font-weight:700;color:#17120E;border-bottom:1px solid #F0E7DB;">${escapeHtml(interacEmail)}</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;font-size:13px;color:#5C5046;border-bottom:1px solid #F0E7DB;">Exact CAD Total</td>
                <td align="right" style="padding:10px 14px;font-size:15px;font-weight:700;color:#9E532E;border-bottom:1px solid #F0E7DB;">${escapeHtml(formatCad(input.totalCents))} CAD</td>
              </tr>
              <tr>
                <td style="padding:10px 14px;font-size:13px;color:#5C5046;">Message / Memo</td>
                <td align="right" style="padding:10px 14px;font-size:14px;font-weight:700;color:#17120E;font-family:monospace;">${escapeHtml(input.orderNumber)}</td>
              </tr>
            </table>
            <p style="margin:10px 0 0;font-size:13px;line-height:1.5;color:#5C4214;">
              Please include <strong>${escapeHtml(input.orderNumber)}</strong> in your transfer memo so we can match your payment right away. <strong>Small-batch roasting starts as soon as your Interac e-Transfer is received.</strong>
            </p>
          </td>
        </tr>
      </table>`
    : '';

  const fulfillmentBlockHtml = isPickup
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E6F4F4;border:1px solid #B5DEDE;border-radius:10px;margin:0 0 18px;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#005C5C;">
            <strong style="display:block;font-size:14px;margin-bottom:4px;">Local Etobicoke Pickup &mdash; $0.00 (Free)</strong>
            Your delivery fee is <strong>$0.00 (Free)</strong>. We will follow up by email to coordinate your Etobicoke pickup window and exact address as soon as your coffee is freshly roasted.
            ${input.pickupNote ? `<div style="margin-top:6px;"><strong>Your pickup note:</strong> ${escapeHtml(input.pickupNote)}</div>` : ''}
          </td>
        </tr>
      </table>`
    : `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;margin:0 0 18px;">
        <tr>
          <td style="padding:12px 16px;font-size:13px;line-height:1.5;color:#4B4037;">
            <strong style="color:#17120E;">Delivery Address:</strong> ${escapeHtml(input.shippingAddress || 'Canadian Standard Delivery')}
          </td>
        </tr>
      </table>`;

  const deliveryLabel = isPickup
    ? 'Local Etobicoke Pickup'
    : 'Canadian Shipping';
  const deliveryValue = isPickup
    ? '$0.00 (Free)'
    : input.shippingCents === 0
      ? 'FREE'
      : formatCad(input.shippingCents);

  const summaryHtml = `
    ${etransferBlockHtml}
    ${fulfillmentBlockHtml}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;">
      <tr>
        <td style="padding:16px 18px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#7F7266;margin-bottom:10px;">
            Order Summary &middot; ${escapeHtml(input.orderNumber)}
          </div>
          ${renderItemsTableHtml(input.items)}
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:12px;">
            <tr>
              <td style="padding:4px 0;font-size:13px;color:#5C5046;">Subtotal</td>
              <td align="right" style="padding:4px 0;font-size:13px;color:#1B1511;">${escapeHtml(formatCad(input.subtotalCents))}</td>
            </tr>
            <tr>
              <td style="padding:4px 0;font-size:13px;color:#5C5046;">${escapeHtml(deliveryLabel)}</td>
              <td align="right" style="padding:4px 0;font-size:13px;font-weight:700;color:${input.shippingCents === 0 ? '#2A7A56' : '#1B1511'};">${escapeHtml(deliveryValue)}</td>
            </tr>
            <tr>
              <td style="padding:10px 0 0;border-top:1.5px solid #E5DBCD;font-size:16px;font-weight:700;color:#17120E;">Total (CAD)</td>
              <td align="right" style="padding:10px 0 0;border-top:1.5px solid #E5DBCD;font-size:18px;font-weight:700;color:#9E532E;">${escapeHtml(formatCad(input.totalCents))} CAD</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;

  const htmlContent = renderEmailShell({
    preheader: isEtransfer
      ? `Order ${input.orderNumber} received — send ${formatCad(input.totalCents)} CAD via Interac e-Transfer to ${interacEmail}.`
      : `Order ${input.orderNumber} confirmed (${formatCad(input.totalCents)} CAD). Fresh small-batch coffee from BurrFect.`,
    badgeText: isEtransfer ? 'Awaiting Interac e-Transfer' : 'Order Confirmed',
    badgeBg: isEtransfer ? '#FDF3DF' : '#E8F5EE',
    badgeColor: isEtransfer ? '#9A6515' : '#2A7A56',
    heading: `Thank you, ${firstName}! Order ${input.orderNumber}`,
    introHtml: isEtransfer
      ? `We've reserved your small-batch coffee order <strong>${escapeHtml(input.orderNumber)}</strong>. Complete your Interac e-Transfer using the details below and we'll fire up the roaster as soon as it arrives.`
      : `Thank you for ordering fresh small-batch single-origin coffee from <strong>BurrFect Coffee Roasters</strong>. Here is your receipt for order <strong>${escapeHtml(input.orderNumber)}</strong>.`,
    bodyHtml: summaryHtml,
  });

  const textLines = [
    `BURRFECT COFFEE ROASTERS — ORDER ${input.orderNumber}`,
    '',
    `Hi ${firstName},`,
    isEtransfer
      ? `We received your order ${input.orderNumber}. Please send your Interac e-Transfer to start roasting:`
      : `Thank you for your BurrFect order ${input.orderNumber}!`,
    '',
    ...(isEtransfer
      ? [
          'INTERAC E-TRANSFER INSTRUCTIONS:',
          `- Send To: ${interacEmail}`,
          `- Exact CAD Total: ${formatCad(input.totalCents)} CAD`,
          `- Memo / Reference: ${input.orderNumber}`,
          '- Roasting starts as soon as your e-Transfer is received.',
          '',
        ]
      : []),
    ...(isPickup
      ? [
          'FULFILLMENT: Local Etobicoke Pickup — $0.00 (Free)',
          'We will follow up by email to coordinate your Etobicoke pickup window once freshly roasted.',
          ...(input.pickupNote ? [`Pickup Note: ${input.pickupNote}`] : []),
          '',
        ]
      : [`DELIVERY ADDRESS: ${input.shippingAddress || 'Canadian Standard Delivery'}`, '']),
    'ITEMS:',
    renderItemsText(input.items),
    '',
    `Subtotal: ${formatCad(input.subtotalCents)}`,
    `${deliveryLabel}: ${deliveryValue}`,
    `Total: ${formatCad(input.totalCents)} CAD`,
    '',
    'SMALL-BATCH SINGLE ORIGIN ROASTED IN CANADA | BURRFECT.CA',
  ];

  const bcc =
    input.customerEmail.toLowerCase() !== ownerBccEmail.toLowerCase()
      ? [{ email: ownerBccEmail, name: DEFAULT_SENDER_NAME }]
      : undefined;

  return sendViaBrevo({
    to: [{ email: input.customerEmail, name: input.customerName || undefined }],
    bcc,
    subject: isEtransfer
      ? `BurrFect Order ${input.orderNumber} — Interac e-Transfer Instructions`
      : `BurrFect Order ${input.orderNumber} Confirmed`,
    htmlContent,
    textContent: textLines.join('\n'),
  });
}

export async function sendEtransferPaidEmail(
  input: EtransferPaidEmailInput
): Promise<EmailSendResult> {
  const ownerBccEmail = DEFAULT_SENDER_EMAIL;
  const isPickup = input.fulfillmentMethod === 'pickup';
  const firstName = (input.customerName || 'Coffee Lover').split(/\s+/)[0];

  const fulfillmentNoteHtml = isPickup
    ? `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#E6F4F4;border:1px solid #B5DEDE;border-radius:10px;margin:16px 0 0;">
        <tr>
          <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#005C5C;">
            <strong>Local Etobicoke Pickup ($0.00):</strong> As soon as your coffee finishes roasting and resting, we'll email you to coordinate your pickup window.
            ${input.pickupNote ? `<div style="margin-top:6px;"><strong>Your pickup note:</strong> ${escapeHtml(input.pickupNote)}</div>` : ''}
          </td>
        </tr>
      </table>`
    : `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;margin:16px 0 0;">
        <tr>
          <td style="padding:12px 16px;font-size:13px;line-height:1.5;color:#4B4037;">
            <strong style="color:#17120E;">Shipping To:</strong> ${escapeHtml(input.shippingAddress || 'Canadian Standard Delivery')}
          </td>
        </tr>
      </table>`;

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;">
      <tr>
        <td style="padding:16px 18px;">
          <div style="font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#9E532E;margin-bottom:10px;">
            Queued for Roasting &middot; ${escapeHtml(input.orderNumber)}
          </div>
          ${renderItemsTableHtml(input.items)}
          <div style="margin-top:12px;font-size:14px;color:#17120E;text-align:right;">
            Paid via Interac e-Transfer: <strong style="color:#2A7A56;">${escapeHtml(formatCad(input.totalCents))} CAD</strong>
          </div>
        </td>
      </tr>
    </table>
    ${fulfillmentNoteHtml}`;

  const htmlContent = renderEmailShell({
    preheader: `We received your Interac e-Transfer for ${input.orderNumber} — your 340g batch is now queued for roasting!`,
    badgeText: 'Payment Received · Queued to Roast',
    badgeBg: '#E8F5EE',
    badgeColor: '#2A7A56',
    heading: `e-Transfer received for ${input.orderNumber}!`,
    introHtml: `Hi ${escapeHtml(firstName)}, we've received your Interac e-Transfer of <strong>${escapeHtml(formatCad(input.totalCents))} CAD</strong>. Your small-batch 340g order is now queued for roasting!`,
    bodyHtml,
  });

  const textLines = [
    `BURRFECT COFFEE ROASTERS — PAYMENT RECEIVED (${input.orderNumber})`,
    '',
    `Hi ${firstName},`,
    `We've received your Interac e-Transfer of ${formatCad(input.totalCents)} CAD for order ${input.orderNumber}.`,
    'Your small-batch 340g coffee order is now queued for roasting!',
    '',
    'ITEMS IN YOUR BATCH:',
    renderItemsText(input.items),
    '',
    isPickup
      ? `FULFILLMENT: Local Etobicoke Pickup ($0.00) — We'll email you once roasted to coordinate your pickup window.${input.pickupNote ? ` (Note: ${input.pickupNote})` : ''}`
      : `SHIPPING TO: ${input.shippingAddress || 'Canadian Standard Delivery'}`,
    '',
    'SMALL-BATCH SINGLE ORIGIN ROASTED IN CANADA | BURRFECT.CA',
  ];

  const bcc =
    input.customerEmail.toLowerCase() !== ownerBccEmail.toLowerCase()
      ? [{ email: ownerBccEmail, name: DEFAULT_SENDER_NAME }]
      : undefined;

  return sendViaBrevo({
    to: [{ email: input.customerEmail, name: input.customerName || undefined }],
    bcc,
    subject: `Payment Received — BurrFect Order ${input.orderNumber} Queued for Roasting`,
    htmlContent,
    textContent: textLines.join('\n'),
  });
}

export interface PasswordResetEmailInput {
  customerEmail: string;
  customerName: string;
  resetUrl: string;
  locale?: 'en' | 'fr';
}

export async function sendPasswordResetEmail(
  input: PasswordResetEmailInput
): Promise<EmailSendResult> {
  const isFr = input.locale === 'fr';
  const firstName = (input.customerName || '').trim().split(/\s+/)[0] || (isFr ? 'amateur de café' : 'Coffee Lover');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;">
      <tr>
        <td style="padding:22px 20px;text-align:center;">
          <a href="${escapeHtml(input.resetUrl)}" style="display:inline-block;background-color:#9E532E;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:999px;">
            ${isFr ? 'Réinitialiser mon mot de passe' : 'Reset My Password'}
          </a>
          <p style="margin:16px 0 0;font-size:12px;line-height:1.55;color:#63564B;">
            ${
              isFr
                ? 'Ce lien est à usage unique et expire dans <strong>30 minutes</strong>. Si vous n’avez pas demandé de réinitialisation, vous pouvez ignorer ce courriel en toute sécurité.'
                : 'This one-time link expires in <strong>30 minutes</strong>. If you did not request a password reset, you can safely ignore this email.'
            }
          </p>
          <p style="margin:12px 0 0;font-size:11px;line-height:1.5;color:#7E7064;word-break:break-all;">
            ${isFr ? 'Ou copiez ce lien dans votre navigateur :' : 'Or copy this link into your browser:'}<br />
            <a href="${escapeHtml(input.resetUrl)}" style="color:#008B8B;">${escapeHtml(input.resetUrl)}</a>
          </p>
        </td>
      </tr>
    </table>`;

  const htmlContent = renderEmailShell({
    preheader: isFr
      ? 'Réinitialisez votre mot de passe BurrFect (lien valide 30 minutes).'
      : 'Reset your BurrFect account password (link valid for 30 minutes).',
    badgeText: isFr ? 'Réinitialisation · 30 min' : 'Password Recovery · 30 min',
    badgeBg: '#FFF3E4',
    badgeColor: '#9E532E',
    heading: isFr ? 'Réinitialisez votre mot de passe' : 'Reset your BurrFect password',
    introHtml: isFr
      ? `Bonjour ${escapeHtml(firstName)}, nous avons reçu une demande de réinitialisation du mot de passe de votre compte BurrFect. Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe.`
      : `Hi ${escapeHtml(firstName)}, we received a request to reset your BurrFect account password. Click the button below to choose a new password.`,
    bodyHtml,
  });

  const textLines = isFr
    ? [
        'BURRFECT COFFEE ROASTERS — RÉINITIALISATION DU MOT DE PASSE',
        '',
        `Bonjour ${firstName},`,
        'Cliquez sur le lien ci-dessous pour choisir un nouveau mot de passe (valide 30 minutes, usage unique) :',
        input.resetUrl,
        '',
        'Si vous n’avez pas demandé cette réinitialisation, ignorez simplement ce courriel.',
      ]
    : [
        'BURRFECT COFFEE ROASTERS — PASSWORD RECOVERY',
        '',
        `Hi ${firstName},`,
        'Click the link below to set a new password (valid for 30 minutes, single-use):',
        input.resetUrl,
        '',
        'If you did not request this reset, you can safely ignore this email.',
      ];

  const result = await sendViaBrevo({
    to: [{ email: input.customerEmail, name: input.customerName || undefined }],
    subject: isFr
      ? 'Réinitialisation de votre mot de passe BurrFect'
      : 'Reset your BurrFect account password',
    htmlContent,
    textContent: textLines.join('\n'),
  });

  if (result.skipped) {
    console.info(`[BurrFect Dev] Password reset link for ${input.customerEmail}: ${input.resetUrl}`);
  }
  return result;
}

export interface EmailVerificationInput {
  customerEmail: string;
  customerName: string;
  verifyUrl: string;
  locale?: 'en' | 'fr';
}

export async function sendEmailVerificationEmail(
  input: EmailVerificationInput
): Promise<EmailSendResult> {
  const isFr = input.locale === 'fr';
  const firstName =
    (input.customerName || '').trim().split(/\s+/)[0] || (isFr ? 'amateur de café' : 'Coffee Lover');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#FFFFFF;border:1px solid #E5DBCD;border-radius:10px;">
      <tr>
        <td style="padding:22px 20px;text-align:center;">
          <a href="${escapeHtml(input.verifyUrl)}" style="display:inline-block;background-color:#008B8B;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:15px;padding:13px 26px;border-radius:999px;">
            ${isFr ? 'Vérifier mon adresse courriel' : 'Verify My Email Address'}
          </a>
          <p style="margin:16px 0 0;font-size:12px;line-height:1.55;color:#63564B;">
            ${
              isFr
                ? 'Ce lien à usage unique expire dans <strong>24 heures</strong>. Une fois votre adresse vérifiée, vous pourrez vous connecter à votre compte BurrFect.'
                : 'This one-time link expires in <strong>24 hours</strong>. Once verified, you can sign in to your BurrFect account.'
            }
          </p>
          <p style="margin:12px 0 0;font-size:11px;line-height:1.5;color:#7E7064;word-break:break-all;">
            ${isFr ? 'Ou copiez ce lien dans votre navigateur :' : 'Or copy this link into your browser:'}<br />
            <a href="${escapeHtml(input.verifyUrl)}" style="color:#008B8B;">${escapeHtml(input.verifyUrl)}</a>
          </p>
        </td>
      </tr>
    </table>`;

  const htmlContent = renderEmailShell({
    preheader: isFr
      ? 'Confirmez votre adresse courriel pour activer votre compte BurrFect.'
      : 'Confirm your email address to activate your BurrFect account.',
    badgeText: isFr ? 'Vérification · 24 h' : 'Email Verification · 24h',
    badgeBg: '#E6F5F5',
    badgeColor: '#006B6B',
    heading: isFr ? 'Bienvenue chez BurrFect !' : 'Welcome to BurrFect!',
    introHtml: isFr
      ? `Bonjour ${escapeHtml(firstName)}, merci d’avoir créé votre compte BurrFect Coffee Roasters. Cliquez sur le bouton ci-dessous pour vérifier votre adresse courriel avant votre première connexion.`
      : `Hi ${escapeHtml(firstName)}, thanks for creating a BurrFect Coffee Roasters account. Click the button below to verify your email address before signing in.`,
    bodyHtml,
  });

  const textLines = isFr
    ? [
        'BURRFECT COFFEE ROASTERS — VÉRIFICATION DE COURRIEL',
        '',
        `Bonjour ${firstName},`,
        'Cliquez sur le lien ci-dessous pour vérifier votre adresse courriel (valide 24 heures, usage unique) :',
        input.verifyUrl,
        '',
        'Une fois vérifié, vous pourrez vous connecter à www.burrfect.ca/account.',
      ]
    : [
        'BURRFECT COFFEE ROASTERS — VERIFY YOUR EMAIL',
        '',
        `Hi ${firstName},`,
        'Click the link below to verify your email address (valid for 24 hours, single-use):',
        input.verifyUrl,
        '',
        'Once verified, you can sign in at www.burrfect.ca/account.',
      ];

  const result = await sendViaBrevo({
    to: [{ email: input.customerEmail, name: input.customerName || undefined }],
    subject: isFr
      ? 'Vérifiez votre adresse courriel — BurrFect Coffee Roasters'
      : 'Verify your email — BurrFect Coffee Roasters',
    htmlContent,
    textContent: textLines.join('\n'),
  });

  if (result.skipped) {
    console.info(`[BurrFect Dev] Email verification link for ${input.customerEmail}: ${input.verifyUrl}`);
  }
  return result;
}
