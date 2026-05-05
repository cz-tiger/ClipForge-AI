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

// Get current user credits
router.get("/credits", auth, async (req, res) => {
  const user = await db.query(
    "SELECT plan, credits FROM users WHERE id = $1",
    [req.user.id]
  );
  res.json(user.rows[0]);
});

// Get user's generation history (newest first), optional search by keyword
router.get("/history", auth, async (req, res) => {
  const { q } = req.query;
  const limit = Math.min(parseInt(req.query.limit) || 50, 100);
  const offset = Math.max(parseInt(req.query.offset) || 0, 0);

  if (q && q.trim()) {
    const keyword = `%${q.trim()}%`;
    const result = await db.query(
      "SELECT id, type, input, output, created_at FROM generations WHERE user_id = $1 AND (input ILIKE $2 OR output ILIKE $2) ORDER BY created_at DESC LIMIT $3 OFFSET $4",
      [req.user.id, keyword, limit, offset]
    );
    return res.json(result.rows);
  }

  const result = await db.query(
    "SELECT id, type, input, output, created_at FROM generations WHERE user_id = $1 ORDER BY created_at DESC LIMIT $2 OFFSET $3",
    [req.user.id, limit, offset]
  );
  res.json(result.rows);
});

module.exports = router;
