require("dotenv").config();
require("express-async-errors");

// Validate required env vars in production
if (process.env.NODE_ENV === "production") {
  const required = ["DATABASE_URL", "JWT_SECRET", "OPENAI_API_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_ID"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error("Missing required environment variables:", missing.join(", "));
    process.exit(1);
  }
}

const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());

// Stripe webhook must be before the JSON body parser (needs raw body)
app.use("/api/webhook", express.raw({ type: "application/json" }), require("./routes/webhook"));

app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/generate", require("./routes/generate"));
app.use("/api/subscription", require("./routes/subscription"));
app.use("/api/templates", require("./routes/templates"));

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "ClipForge API" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

// Startup migrations
(async () => {
  try {
    await require("./db").query(
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS last_free_credit_at TIMESTAMP"
    );
    console.log("Migration: added last_free_credit_at");
  } catch (e) {
    console.error("Migration failed:", e.message);
  }
  try {
    await require("./db").query(
      "ALTER TABLE generations ADD COLUMN IF NOT EXISTS favorite BOOLEAN DEFAULT false"
    );
    console.log("Migration: added favorite column");
  } catch (e) {
    console.error("Migration failed:", e.message);
  }
})();

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
