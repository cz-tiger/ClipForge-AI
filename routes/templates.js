const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

// List all templates (optionally filter by tag)
router.get("/", async (req, res) => {
  const { tag } = req.query;

  if (tag) {
    const result = await db.query(
      "SELECT id, name, description, tags, use_count FROM templates WHERE $1 = ANY(tags) ORDER BY use_count DESC",
      [tag]
    );
    return res.json(result.rows);
  }

  const result = await db.query(
    "SELECT id, name, description, tags, use_count FROM templates ORDER BY use_count DESC"
  );
  res.json(result.rows);
});

// Get single template with full structure
router.get("/:id", async (req, res) => {
  const result = await db.query("SELECT * FROM templates WHERE id = $1", [
    req.params.id,
  ]);

  if (result.rows.length === 0) {
    return res.status(404).json({ error: "Template not found" });
  }

  res.json(result.rows[0]);
});

// Increment use count (called when user generates with this template)
router.post("/:id/use", async (req, res) => {
  const result = await db.query(
    "UPDATE templates SET use_count = use_count + 1 WHERE id = $1 RETURNING use_count",
    [req.params.id]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ error: "Template not found" });
  }

  res.json({ use_count: result.rows[0].use_count });
});

module.exports = router;
