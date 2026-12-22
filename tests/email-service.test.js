const test = require("node:test");
const assert = require("node:assert/strict");
const { buildOrderConfirmationEmail } = require("../email-service");

test("builds a confirmation with order details and an inline QR attachment", () => {
  const message = buildOrderConfirmationEmail({
    recipient: "student@example.com",
    userName: "A student",
    order: {
      orderNumber: "KB-ABC-123",
      courtName: "Central Food Court",
      pickupLocation: "Counter 3 · Central Food Court",
      pickupSlot: "12:30 PM · Lunch break",
      items: [{ name: "Paneer Wrap", unitPrice: 99, quantity: 2 }],
      totalAmount: 198
    },
    qrBuffer: Buffer.from("qr-image")
  });

  assert.equal(message.to, "student@example.com");
  assert.match(message.subject, /KB-ABC-123/);
  assert.match(message.text, /Pickup time: 12:30 PM/);
  assert.match(message.html, /Paneer Wrap × 2/);
  assert.equal(message.attachments[0].cid, "kitebite-pickup-pass");
  assert.deepEqual(message.attachments[0].content, Buffer.from("qr-image"));
});

test("escapes user and order-provided text in the HTML email", () => {
  const message = buildOrderConfirmationEmail({
    recipient: "student@example.com",
    userName: "<img src=x>",
    order: {
      orderNumber: "KB-ABC-123",
      courtName: "<script>alert(1)</script>",
      pickupLocation: "Counter 3",
      pickupSlot: "12:30 PM",
      items: [{ name: "<b>Meal</b>", unitPrice: 10, quantity: 1 }],
      totalAmount: 10
    },
    qrBuffer: Buffer.from("qr-image")
  });

  assert.doesNotMatch(message.html, /<script>|<img src=x>|<b>Meal<\/b>/);
  assert.match(message.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
});
