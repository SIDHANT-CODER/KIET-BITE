const nodemailer = require("nodemailer");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatPrice(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);
}

function buildOrderConfirmationEmail({ recipient, userName, order, qrBuffer }) {
  if (!Buffer.isBuffer(qrBuffer)) {
    throw new TypeError("A QR image buffer is required to send the pickup pass.");
  }

  const safeName = escapeHtml(userName);
  const itemRows = order.items.map((item) => `
    <tr>
      <td>${escapeHtml(item.name)} × ${item.quantity}</td>
      <td>${formatPrice(item.unitPrice * item.quantity)}</td>
    </tr>`).join("");
  const textItems = order.items.map((item) =>
    `${item.name} × ${item.quantity} — ${formatPrice(item.unitPrice * item.quantity)}`
  ).join("\n");

  return {
    to: recipient,
    subject: `KITE Bite order confirmed — ${order.orderNumber}`,
    text: [
      `Hi ${userName},`,
      "",
      `Your order ${order.orderNumber} is confirmed.`,
      `Food court: ${order.courtName}`,
      `Pickup counter: ${order.pickupLocation}`,
      `Pickup time: ${order.pickupSlot}`,
      "",
      "Items:",
      textItems,
      `Total paid: ${formatPrice(order.totalAmount)}`,
      "",
      "Your QR pickup pass is attached to this email."
    ].join("\n"),
    html: `<!doctype html>
<html lang="en">
  <body style="font-family:Arial,sans-serif;color:#1f2b3d;line-height:1.5">
    <h1 style="color:#e06b38">Your order is confirmed!</h1>
    <p>Hi ${safeName}, your KITE Bite order <strong>${escapeHtml(order.orderNumber)}</strong> is ready to track.</p>
    <p><strong>Food court:</strong> ${escapeHtml(order.courtName)}<br>
       <strong>Pickup counter:</strong> ${escapeHtml(order.pickupLocation)}<br>
       <strong>Pickup time:</strong> ${escapeHtml(order.pickupSlot)}</p>
    <h2>Order details</h2>
    <table style="border-collapse:collapse;width:100%">
      <tbody>${itemRows}</tbody>
      <tfoot><tr><th style="text-align:left">Total paid</th><th style="text-align:right">${formatPrice(order.totalAmount)}</th></tr></tfoot>
    </table>
    <h2>Your QR pickup pass</h2>
    <p>Show this QR code to the vendor at the pickup counter.</p>
    <img src="cid:kitebite-pickup-pass" alt="QR pickup pass" width="240" height="240">
  </body>
</html>`,
    attachments: [{
      filename: `kitebite-${order.orderNumber}-pickup.png`,
      content: qrBuffer,
      contentType: "image/png",
      cid: "kitebite-pickup-pass"
    }]
  };
}

function createTransport(env) {
  const host = env.SMTP_HOST;
  const port = Number(env.SMTP_PORT);
  const from = env.EMAIL_FROM;
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS;

  if (!host || !env.SMTP_PORT || !from) {
    throw new Error("Set SMTP_HOST, SMTP_PORT, and EMAIL_FROM to enable order emails.");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number.");
  }
  if (Boolean(user) !== Boolean(pass)) {
    throw new Error("Set both SMTP_USER and SMTP_PASS, or leave both blank.");
  }

  return {
    from,
    transporter: nodemailer.createTransport({
      host,
      port,
      secure: env.SMTP_SECURE === "true" || port === 465,
      ...(user ? { auth: { user, pass } } : {}),
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000
    })
  };
}

async function sendOrderConfirmationEmail(details, env = process.env) {
  const message = buildOrderConfirmationEmail(details);
  const { from, transporter } = createTransport(env);
  await transporter.sendMail({ from, ...message });
}

module.exports = { buildOrderConfirmationEmail, sendOrderConfirmationEmail };
