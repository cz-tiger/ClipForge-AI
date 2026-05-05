import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import { generate } from "../lib/api";

function CopyButton({ text, label }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard not available */ }
  };
  return (
    <button
      onClick={handleCopy}
      className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition font-medium"
    >
      {copied ? "Copied!" : label}
    </button>
  );
}

function ScriptStats({ text }) {
  const chars = text.length;
  const words = text.split(/\s+/).filter(Boolean).length;
  const duration = Math.round(chars / 4);
  const label =
    duration < 30 ? "15-30 sec" :
    duration < 60 ? "30-60 sec" :
    duration < 120 ? "1-2 min" :
    "2+ min";
  return (
    <div className="flex gap-3 text-xs text-gray-500 mt-2">
      <span>{chars} chars</span>
      <span>{words} words</span>
      <span>~{label}</span>
    </div>
  );
}

export default function History() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showFavorites, setShowFavorites] = useState(false);
  const [toggling, setToggling] = useState({});
  const timerRef = useRef(null);

  // Debounce search input (300ms)
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [search]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoadingHistory(true);
      setError("");
      try {
        const data = await generate.history(debouncedSearch || undefined, { favorites: showFavorites });
        setItems(data);
      } catch (err) {
        setError(err.message || "Failed to load history");
      } finally {
        setLoadingHistory(false);
      }
    })();
  }, [user, debouncedSearch, showFavorites]);

  if (loading || !user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-16 pb-20">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Generation History</h1>
          <p className="text-gray-400 text-sm mt-1">
            Your previously generated scripts
          </p>
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition font-medium"
        >
          &larr; Dashboard
        </button>
      </div>

      {/* Search + filter */}
      <div className="flex gap-3 mb-6">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by topic or content..."
          className="flex-1 px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent text-sm"
        />
        <button
          onClick={() => { setShowFavorites(!showFavorites); setSearch(""); }}
          className={`px-3 py-2 rounded-lg text-xs font-medium transition ${
            showFavorites
              ? "bg-yellow-600/30 text-yellow-400 border border-yellow-600/50"
              : "bg-gray-800 text-gray-400 hover:text-white border border-transparent"
          }`}
        >
          {showFavorites ? "★ Favorites" : "☆ Favorites"}
        </button>
      </div>

      {/* Result count */}
      {!loadingHistory && !error && items.length > 0 && (
        <p className="text-xs text-gray-500 mb-4">
          {items.length} result{items.length !== 1 ? "s" : ""}
          {debouncedSearch && ` for "${debouncedSearch}"`}
        </p>
      )}

      {loadingHistory ? (
        <div className="text-center text-gray-500 py-12">Loading...</div>
      ) : error ? (
        <div className="text-center py-12">
          <p className="text-red-400 mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-purple-400 hover:underline text-sm"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center text-gray-500 py-12">
          <p className="mb-2">
            {debouncedSearch
              ? `No scripts matching "${debouncedSearch}".`
              : "No scripts generated yet."}
          </p>
          <button
            onClick={() => router.push("/dashboard")}
            className="text-purple-400 hover:underline text-sm"
          >
            {debouncedSearch ? "Clear search &rarr;" : "Generate your first script &rarr;"}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-gray-900 rounded-xl p-6 border border-gray-800"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="min-w-0 flex-1 mr-4 flex items-center gap-2">
                  <button
                    onClick={async () => {
                      setToggling((prev) => ({ ...prev, [item.id]: true }));
                      try {
                        const res = await generate.favorite(item.id);
                        setItems((prev) =>
                          prev.map((i) =>
                            i.id === item.id ? { ...i, favorite: res.favorite } : i
                          )
                        );
                      } catch { /* ignore */ }
                      setToggling((prev) => ({ ...prev, [item.id]: false }));
                    }}
                    disabled={toggling[item.id]}
                    className={`text-base transition shrink-0 ${
                      item.favorite ? "text-yellow-400" : "text-gray-600 hover:text-gray-400"
                    }`}
                  >
                    {item.favorite ? "★" : "☆"}
                  </button>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-purple-400 truncate">
                      {item.input}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {new Date(item.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <CopyButton text={item.output} label="Copy Script" />
                  <button
                    onClick={() => router.push("/dashboard")}
                    className="text-xs px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 transition font-medium"
                  >
                    Use Again
                  </button>
                </div>
              </div>
              <ScriptStats text={item.output} />
              <pre className="whitespace-pre-wrap text-gray-300 text-xs leading-relaxed font-sans bg-gray-950 rounded-lg p-4 max-h-48 overflow-y-auto">
                {item.output}
              </pre>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
