const express = require("express");
const db = require("../db");
const auth = require("../middleware/auth");
const { generateText } = require("../services/openai");

const router = express.Router();

// 生成脚本（核心）
router.post("/script", auth, async (req, res) => {
  const { topic } = req.body;

  const user = await db.query("SELECT * FROM users WHERE id=$1", [req.user.id]);

  // 限制免费次数
  if (user.rows[0].plan === "free" && user.rows[0].credits <= 0) {
    return res.status(403).json({ error: "No credits left" });
  }

  const prompt = `
你是短视频爆款专家，请生成一个高转化脚本：

主题：${topic}

结构：
1. 开头钩子（3秒）
2. 内容
3. 结尾引导关注
`;

  const output = await generateText(prompt);

  // 扣次数
  await db.query("UPDATE users SET credits = credits - 1 WHERE id=$1", [
    req.user.id,
  ]);

  // 存记录
  await db.query(
    "INSERT INTO generations (user_id,type,input,output) VALUES ($1,$2,$3,$4)",
    [req.user.id, "script", topic, output]
  );

  res.json({ output });
});

module.exports = router;
