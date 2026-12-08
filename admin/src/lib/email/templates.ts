// Every value that can come from a customer or the database goes through
// escapeHtml(), so nobody can inject links or markup into our emails.
import { escapeHtml, formatINR } from "@/lib/utils";

function wrapLuxuryEmail(title: string, eyebrow: string, bodyHtml: string): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://vkformen.in";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#EAE1D5;color:#0D0A0C;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#EAE1D5;padding:40px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#FFFFFF;border:1px solid #CE936D;">
          <tr>
            <td style="background-color:#0D0A0C;padding:32px 36px;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#CE936D;">${escapeHtml(eyebrow)}</p>
              <h1 style="margin:0;font-family:Georgia,serif;font-weight:400;font-size:26px;letter-spacing:4px;color:#EAE1D5;">VK FOR MEN</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:36px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#E7CBB4;padding:24px 36px;border-top:1px solid #CE936D;text-align:center;">
              <p style="margin:0 0 8px 0;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#39303C;">VK FOR MEN Atelier &amp; Client Concierge</p>
              <p style="margin:0;font-size:12px;color:#39303C;">
                <a href="${siteUrl}/account" style="color:#D44725;text-decoration:underline;">View Order History</a>
                &nbsp;&middot;&nbsp;
                <a href="${siteUrl}/track-order" style="color:#D44725;text-decoration:underline;">Track Order</a>
                &nbsp;&middot;&nbsp;
                <a href="${siteUrl}/contact" style="color:#D44725;text-decoration:underline;">Contact Support</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function buildOrderConfirmationEmail(params: {
  orderNumber: string;
  customerName: string;
  items: Array<{
    productName: string;
    variantLabel: string;
    quantity: number;
    lineTotal: number;
  }>;
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: string;
}) {
  const rows = params.items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #CE936D;font-size:14px;color:#0D0A0C;">
          <strong>${escapeHtml(i.productName)}</strong><br/>
          <span style="font-size:12px;color:#39303C;">${escapeHtml(i.variantLabel)} &times; ${escapeHtml(i.quantity)}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #CE936D;font-size:14px;color:#0D0A0C;text-align:right;">
          ${formatINR(i.lineTotal)}
        </td>
      </tr>`
    )
    .join("");

  const body = `
    <h2 style="margin:0 0 12px 0;font-family:Georgia,serif;font-weight:400;font-size:24px;color:#0D0A0C;">Order Confirmed</h2>
    <p style="margin:0 0 24px 0;font-size:14px;line-height:1.6;color:#39303C;">
      Dear ${escapeHtml(params.customerName)}, thank you for your order with VK FOR MEN. Your pieces are now being prepared by our atelier team.
    </p>
    <p style="margin:0 0 20px 0;padding:12px 16px;background-color:#E7CBB4;border-left:3px solid #D44725;font-size:13px;letter-spacing:1px;">
      <strong>ORDER REFERENCE:</strong> ${escapeHtml(params.orderNumber)}<br/>
      <strong>PAYMENT METHOD:</strong> ${escapeHtml(params.paymentMethod.toUpperCase())}
    </p>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
      ${rows}
    </table>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;color:#39303C;">
      <tr><td style="padding:4px 0;">Subtotal</td><td align="right">${formatINR(params.subtotal)}</td></tr>
      ${params.discountAmount > 0 ? `<tr><td style="padding:4px 0;">Discount</td><td align="right">-${formatINR(params.discountAmount)}</td></tr>` : ""}
      <tr><td style="padding:4px 0;">Shipping</td><td align="right">${params.shippingFee === 0 ? "Complimentary" : formatINR(params.shippingFee)}</td></tr>
      <tr><td style="padding:12px 0 0 0;font-size:16px;color:#0D0A0C;border-top:1px solid #0D0A0C;"><strong>Total</strong></td><td style="padding:12px 0 0 0;font-size:16px;color:#0D0A0C;border-top:1px solid #0D0A0C;" align="right"><strong>${formatINR(params.totalAmount)}</strong></td></tr>
    </table>
  `;

  return wrapLuxuryEmail(
    `Order Confirmed — ${params.orderNumber}`,
    "Order Confirmation",
    body
  );
}

export function buildLifecycleEmail(params: {
  eyebrow: string;
  headline: string;
  orderNumber: string;
  message: string;
  ctaLabel?: string;
  ctaUrl?: string;
  metaLines?: Array<{ label: string; value: string }>;
}) {
  const metaHtml = params.metaLines?.length
    ? `<div style="margin:20px 0;padding:16px;background-color:#E7CBB4;border-left:3px solid #D44725;font-size:13px;line-height:1.7;">
        ${params.metaLines
          .map((m) => `<div><strong style="text-transform:uppercase;letter-spacing:1px;font-size:11px;color:#39303C;">${escapeHtml(m.label)}:</strong> <span style="color:#0D0A0C;">${escapeHtml(m.value)}</span></div>`)
          .join("")}
      </div>`
    : "";

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<p style="margin:28px 0 0 0;"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background-color:#D44725;color:#EAE1D5;text-decoration:none;padding:14px 28px;font-size:11px;letter-spacing:2px;text-transform:uppercase;">${escapeHtml(params.ctaLabel)}</a></p>`
      : "";

  const body = `
    <h2 style="margin:0 0 12px 0;font-family:Georgia,serif;font-weight:400;font-size:24px;color:#0D0A0C;">${escapeHtml(params.headline)}</h2>
    <p style="margin:0 0 12px 0;font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#CE936D;">Order ${escapeHtml(params.orderNumber)}</p>
    <p style="margin:0;font-size:14px;line-height:1.65;color:#39303C;">${escapeHtml(params.message)}</p>
    ${metaHtml}
    ${ctaHtml}
  `;

  return wrapLuxuryEmail(params.headline, params.eyebrow, body);
}
