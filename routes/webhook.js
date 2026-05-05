const Stripe = require("stripe");
const db = require("../db");

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

async function handleWebhook(req, res) {
  const sig = req.headers["stripe-signature"];

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    return res.status(400).json({ error: "Invalid signature" });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      const userId = session.metadata?.userId;

      if (!userId) {
        console.error("Webhook: no userId in session metadata");
        break;
      }

      const sub = session.subscription;
      const expiresAt = new Date(
        Date.now() + 30 * 24 * 60 * 60 * 1000
      ).toISOString();

      // Upgrade user to pro
      await db.query(
        "UPDATE users SET plan = $1, credits = $2 WHERE id = $3",
        ["pro", 999999, userId]
      );

      // Record subscription
      await db.query(
        "INSERT INTO subscriptions (user_id, plan, status, stripe_session_id, expires_at) VALUES ($1, $2, $3, $4, $5)",
        [userId, "pro", "active", session.id, expiresAt]
      );

      console.log("Webhook: user", userId, "upgraded to pro");
      break;
    }

    case "customer.subscription.deleted": {
      // Find the user by subscription metadata (not stored in this event directly).
      // We look up via the stored subscription record.
      const subscription = event.data.object;
      const result = await db.query(
        "SELECT user_id FROM subscriptions WHERE stripe_session_id = $1",
        [subscription.id]
      );

      if (result.rows.length > 0) {
        const userId = result.rows[0].user_id;
        await db.query(
          "UPDATE users SET plan = $1, credits = $2 WHERE id = $3",
          ["free", 3, userId]
        );
        console.log("Webhook: user", userId, "downgraded to free");
      }
      break;
    }

    default:
      console.log("Webhook: unhandled event type", event.type);
  }

  res.json({ received: true });
}

module.exports = handleWebhook;
