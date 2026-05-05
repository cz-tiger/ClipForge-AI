CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE,
  password TEXT,
  plan TEXT DEFAULT 'free',
  credits INT DEFAULT 3,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE generations (
  id SERIAL PRIMARY KEY,
  user_id INT,
  type TEXT,
  input TEXT,
  output TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INT,
  plan TEXT,
  status TEXT,
  stripe_session_id TEXT,
  expires_at TIMESTAMP
);
