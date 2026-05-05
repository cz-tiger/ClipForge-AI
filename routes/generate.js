const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");
const { generateText } = require("../services/openai");

const router = express.Router();

router.post("/script", auth, async (req, res) => {
  const { topic, templateId } = req.body;

  if (!topic || !topic.trim()) {
    return res.status(400).json({ error: "Topic is required" });
  }

  // Atomic credit deduction — prevents race condition
  const result = await db.query(
    "UPDATE users SET credits = credits - 1 WHERE id = $1 AND credits > 0 RETURNING credits, plan",
    [req.user.id]
  );

  if (result.rows.length === 0) {
    return res.status(403).json({ error: "No credits left" });
  }

  const { plan } = result.rows[0];
  let structure = `Structure:
1. Opening hook (3 seconds)
2. Content
3. Ending call-to-action`;

  // If a template was selected, use its structure
  if (templateId) {
    const tmpl = await db.query("SELECT * FROM templates WHERE id = $1", [
      templateId,
    ]);
    if (tmpl.rows.length > 0) {
      structure = tmpl.rows[0].structure;
      await db.query("UPDATE templates SET use_count = use_count + 1 WHERE id = $1", [templateId]);
    }
  }

  const prompt = `You are a short video viral expert. Generate a high-conversion script.

Topic: ${topic}

${structure}`;

  const output = await generateText(prompt);

  // Save record
  await db.query(
    "INSERT INTO generations (user_id, type, input, output) VALUES ($1, $2, $3, $4)",
    [req.user.id, "script", topic, output]
  );

  res.json({ output, plan, credits: result.rows[0].credits });
});

// Get current user credits + daily claim eligibility
router.get("/credits", auth, async (req, res) => {
  const user = await db.query(
    "SELECT plan, credits, last_free_credit_at FROM users WHERE id = $1",
    [req.user.id]
  );

  const u = user.rows[0];
  const canClaim = u.plan === "free" && (
    !u.last_free_credit_at ||
    Date.now() - new Date(u.last_free_credit_at).getTime() > 24 * 60 * 60 * 1000
  );

  res.json({
    plan: u.plan,
    credits: u.credits,
    can_claim_daily: canClaim,
  });
});

// Claim daily free credit (free users, once per 24h)
router.post("/claim-daily", auth, async (req, res) => {
  const user = await db.query(
    "SELECT plan, credits, last_free_credit_at FROM users WHERE id = $1",
    [req.user.id]
  );

  const u = user.rows[0];
  if (u.plan !== "free") {
    return res.status(400).json({ error: "Only free users can claim daily credits" });
  }

  if (u.last_free_credit_at) {
    const elapsed = Date.now() - new Date(u.last_free_credit_at).getTime();
    if (elapsed < 24 * 60 * 60 * 1000) {
      const remaining = Math.ceil((24 * 60 * 60 * 1000 - elapsed) / 1000);
      return res.status(429).json({
        error: "Daily credit already claimed",
        next_free_in_seconds: remaining,
      });
    }
  }

  const result = await db.query(
    "UPDATE users SET credits = credits + 1, last_free_credit_at = CURRENT_TIMESTAMP WHERE id = $1 RETURNING credits",
    [req.user.id]
  );

  res.json({
    credits: result.rows[0].credits,
    next_free_in_seconds: 24 * 60 * 60,
  });
});

module.exports = router;
