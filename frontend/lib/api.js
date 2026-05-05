const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

async function request(path, options = {}) {
  const token = localStorage.getItem("token");

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.error || "Request failed");
  }

  return data;
}

export const auth = {
  register: (email, password) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
};

export const generate = {
  script: (topic, templateId) =>
    request("/generate/script", {
      method: "POST",
      body: JSON.stringify({ topic, templateId }),
    }),
  credits: () => request("/generate/credits"),
  history: (q, opts = {}) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (opts.favorites) params.set("favorites", "true");
    const qs = params.toString();
    return request(`/generate/history${qs ? `?${qs}` : ""}`);
  },
  favorite: (id) =>
    request(`/generate/${id}/favorite`, { method: "POST" }),
  stats: () => request("/generate/stats"),
  claimDaily: () =>
    request("/generate/claim-daily", { method: "POST" }),
};

export const subscription = {
  createCheckout: () =>
    request("/subscription/create-checkout", {
      method: "POST",
    }),
};

export const templates = {
  list: () => request("/templates"),
  get: (id) => request(`/templates/${id}`),
};
