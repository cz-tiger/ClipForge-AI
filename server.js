require("dotenv").config();

const express = require("express");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const generateRoutes = require("./routes/generate");
const subRoutes = require("./routes/subscription");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/generate", generateRoutes);
app.use("/api/subscription", subRoutes);

app.get("/", (req, res) => {
  res.send("ClipForge API Running 🚀");
});

app.listen(process.env.PORT, () => {
  console.log("Server running on port " + process.env.PORT);
});
