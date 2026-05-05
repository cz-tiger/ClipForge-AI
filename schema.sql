-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  plan TEXT DEFAULT 'free',
  credits INT DEFAULT 3,
  last_free_credit_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);

-- Generations table
CREATE TABLE generations (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  input TEXT,
  output TEXT,
  favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_generations_user_id ON generations(user_id);

-- Subscriptions table
CREATE TABLE subscriptions (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan TEXT NOT NULL,
  status TEXT NOT NULL,
  stripe_session_id TEXT,
  stripe_subscription_id TEXT,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);

-- Templates table (viral script structures)
CREATE TABLE templates (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  structure TEXT NOT NULL,
  tags TEXT[],
  use_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Seed viral templates
INSERT INTO templates (name, description, structure, tags) VALUES
(
  'Problem-Solution',
  'Hook with a pain point, agitate it, then present your solution.',
  '1. Opening hook: "Are you struggling with [problem]?"\n2. Agitate the pain point (why it hurts)\n3. Reveal the solution\n4. How it works (simple steps)\n5. Call to action: "Try it today"',
  ARRAY['hook', 'conversion', 'educational']
),
(
  'Listicle',
  'Numbered list format — high retention, easy to follow.',
  '1. Opening hook: "Top [N] ways to [goal]"\n2. Preview: "Here''s what we''ll cover"\n3. Item 1 with explanation\n4. Item 2 with explanation\n5. Item 3 with explanation\n6. Bonus tip\n7. Call to action: "Save this for later"',
  ARRAY['list', 'educational', 'high-retention']
),
(
  'Storytelling',
  'Personal story → lesson learned → actionable advice.',
  '1. Opening hook: "I used to [struggle] until I discovered [X]"\n2. Set the scene (background)\n3. The conflict/challenge\n4. The turning point\n5. What I learned\n6. Actionable tip for the viewer\n7. Call to action: "Share your story below"',
  ARRAY['story', 'engagement', 'personal']
),
(
  'Myth Buster',
  'Challenge a common belief — creates curiosity and tension.',
  '1. Opening hook: "Everything you know about [topic] is wrong"\n2. State the common myth\n3. Why people believe it\n4. The truth (with evidence)\n5. What to do instead\n6. Call to action: "Follow for more truth bombs"',
  ARRAY['myth', 'controversial', 'high-engagement']
),
(
  'Comparison',
  'X vs Y — let viewers decide which is better.',
  '1. Opening hook: "X vs Y: which one is actually better?"\n2. Quick intro to both options\n3. Round 1: [criteria] — winner\n4. Round 2: [criteria] — winner\n5. Round 3: [criteria] — winner\n6. Final verdict\n7. Call to action: "Which one do you use?"',
  ARRAY['comparison', 'educational', 'engagement']
),
(
  'Controversial Opinion',
  'Bold take that sparks debate and comments.',
  '1. Opening hook: "Everyone says [X], but I think they''re wrong"\n2. State the popular opinion\n3. Why I disagree\n4. My evidence/experience\n5. The alternative perspective\n6. Invite discussion: "Agree or disagree? Let me know"',
  ARRAY['controversial', 'debate', 'high-engagement']
),
(
  'Behind the Scenes',
  'Show how something is made — satisfies curiosity.',
  '1. Opening hook: "Here''s how I actually [do/create X]"\n2. The process (step by step)\n3. Tools/resources I use\n4. The result\n5. Key takeaway\n6. Call to action: "Subscribe for more behind-the-scenes"',
  ARRAY['behind-the-scenes', 'educational', 'authentic']
);
