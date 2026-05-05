// Initialize database schema and run migrations for production.
// Usage: node scripts/init-db.js
// Railway can run this as a post-deploy task.

const fs = require("fs");
const path = require("path");
const { Client } = require("pg");

require("dotenv").config();

async function main() {
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    ssl:
      process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : false,
  });

  await client.connect();
  console.log("Connected to database");

  // Run schema.sql
  const schema = fs.readFileSync(
    path.join(__dirname, "..", "schema.sql"),
    "utf-8"
  );
  await client.query(schema);
  console.log("Schema applied");

  // Run migrations for columns added after initial schema
  const migrations = [
    "ALTER TABLE users ADD COLUMN IF NOT EXISTS last_free_credit_at TIMESTAMP",
    "ALTER TABLE generations ADD COLUMN IF NOT EXISTS favorite BOOLEAN DEFAULT false",
  ];

  for (const sql of migrations) {
    await client.query(sql);
    console.log("Migration:", sql.slice(0, 60) + "...");
  }

  await client.end();
  console.log("Done");
}

main().catch((err) => {
  console.error("init-db failed:", err);
  process.exit(1);
});
