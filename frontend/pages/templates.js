import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "../context/AuthContext";
import { templates as tmplApi } from "../lib/api";

const tagColors = {
  hook: "bg-blue-900/50 text-blue-300",
  conversion: "bg-green-900/50 text-green-300",
  educational: "bg-indigo-900/50 text-indigo-300",
  "high-retention": "bg-purple-900/50 text-purple-300",
  engagement: "bg-pink-900/50 text-pink-300",
  personal: "bg-yellow-900/50 text-yellow-300",
  myth: "bg-red-900/50 text-red-300",
  controversial: "bg-orange-900/50 text-orange-300",
  story: "bg-teal-900/50 text-teal-300",
  list: "bg-cyan-900/50 text-cyan-300",
  comparison: "bg-violet-900/50 text-violet-300",
  debate: "bg-rose-900/50 text-rose-300",
  "behind-the-scenes": "bg-gray-700/50 text-gray-300",
  "high-engagement": "bg-fuchsia-900/50 text-fuchsia-300",
  authentic: "bg-emerald-900/50 text-emerald-300",
};

export default function Templates() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const data = await tmplApi.list();
        setTemplates(data);
      } catch {
        // Backend may not be running
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="max-5xl mx-auto px-4 pt-16 pb-20">
      <div className="mb-10">
        <h1 className="text-3xl font-bold mb-2">Viral Script Templates</h1>
        <p className="text-gray-400">
          Choose a proven structure for your next viral video.
        </p>
      </div>

      {loading && (
        <p className="text-gray-500 text-center py-12">Loading...</p>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {templates.map((t) => (
          <div
            key={t.id}
            className="bg-gray-900 rounded-xl p-6 border border-gray-800 hover:border-gray-700 transition"
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-bold">{t.name}</h3>
              <span className="text-xs text-gray-500">
                {t.use_count} uses
              </span>
            </div>
            <p className="text-sm text-gray-400 mb-4">{t.description}</p>
            <div className="flex flex-wrap gap-1.5 mb-4">
              {(t.tags || []).map((tag) => (
                <span
                  key={tag}
                  className={`px-2 py-0.5 rounded text-xs ${
                    tagColors[tag] || "bg-gray-800 text-gray-400"
                  }`}
                >
                  {tag}
                </span>
              ))}
            </div>
            <Link
              href={
                user
                  ? `/dashboard?template=${t.id}`
                  : "/register"
              }
              className="inline-block text-sm text-purple-400 hover:text-purple-300 font-medium transition"
            >
              Use this template &rarr;
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
