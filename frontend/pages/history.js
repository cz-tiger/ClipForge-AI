import { useState, useEffect } from "react";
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

export default function History() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const data = await generate.history();
        setItems(data);
      } catch {
        // backend may be down
      } finally {
        setLoadingHistory(false);
      }
    })();
  }, [user]);

  if (loading || !user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-16 pb-20">
      <div className="mb-10">
        <h1 className="text-3xl font-bold">Generation History</h1>
        <p className="text-gray-400 text-sm mt-1">
          Your previously generated scripts
        </p>
      </div>

      {loadingHistory ? (
        <div className="text-center text-gray-500 py-12">Loading...</div>
      ) : items.length === 0 ? (
        <div className="text-center text-gray-500 py-12">
          <p className="mb-2">No scripts generated yet.</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="text-purple-400 hover:underline text-sm"
          >
            Generate your first script &rarr;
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
                <div className="min-w-0 flex-1 mr-4">
                  <h3 className="text-sm font-semibold text-purple-400 truncate">
                    {item.input}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(item.created_at).toLocaleString()}
                  </p>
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
