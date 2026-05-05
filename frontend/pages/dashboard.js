import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import ScriptForm from "../components/ScriptForm";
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

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [script, setScript] = useState(null);
  const [editScript, setEditScript] = useState("");
  const [credits, setCredits] = useState(null);
  const [plan, setPlan] = useState("free");
  const [canClaimDaily, setCanClaimDaily] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [templates, setTemplates] = useState([]);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { generate: genApi, templates: tmplApi } = await import("../lib/api");
        const data = await genApi.credits();
        setCredits(data.credits);
        setPlan(data.plan);
        setCanClaimDaily(data.can_claim_daily);

        const tmpls = await tmplApi.list();
        setTemplates(tmpls);
      } catch {
        // Backend may not be running
      }
    })();
  }, [user]);

  const handleGenerated = (data) => {
    setScript(data.output);
    setEditScript(data.output);
    setCredits(data.credits);
  };

  const handleClaimDaily = async () => {
    setClaiming(true);
    try {
      const data = await generate.claimDaily();
      setCredits(data.credits);
      setCanClaimDaily(false);
    } catch {
      // already claimed
    } finally {
      setClaiming(false);
    }
  };

  if (loading || !user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-16 pb-20">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-400 text-sm mt-1">
            Plan: <span className="text-purple-400 capitalize">{plan}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="bg-gray-800 px-4 py-2 rounded-lg text-sm">
            Credits:{" "}
            <span className="text-purple-400 font-bold">
              {credits !== null ? credits : "..."}
            </span>
          </div>
          {canClaimDaily && plan === "free" && (
            <button
              onClick={handleClaimDaily}
              disabled={claiming}
              className="text-xs px-3 py-2 rounded-lg bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium transition"
            >
              {claiming ? "Claiming..." : "+1 Daily Free"}
            </button>
          )}
        </div>
      </div>

      {/* Template selector */}
      {templates.length > 0 && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-8">
          <h2 className="text-sm font-semibold text-gray-400 mb-3">
            Script Template
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setSelectedTemplate(null)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                !selectedTemplate
                  ? "bg-purple-600 text-white"
                  : "bg-gray-800 text-gray-400 hover:text-white"
              }`}
            >
              Default
            </button>
            {templates.map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedTemplate(t)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  selectedTemplate?.id === t.id
                    ? "bg-purple-600 text-white"
                    : "bg-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                {t.name}
              </button>
            ))}
          </div>
          {selectedTemplate && (
            <p className="text-xs text-gray-500 mt-2">
              {selectedTemplate.description}
            </p>
          )}
        </div>
      )}

      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-8">
        <h2 className="text-lg font-semibold mb-4">Generate Script</h2>
        <ScriptForm
          templateId={selectedTemplate?.id}
          onGenerated={handleGenerated}
        />
      </div>

      {(credits === 0 || (credits !== null && credits <= 0)) && plan === "free" && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-4 mb-8 text-center">
          <p className="text-yellow-300 mb-2">You&apos;re out of credits!</p>
          <div className="flex items-center justify-center gap-3">
            {canClaimDaily && (
              <button
                onClick={handleClaimDaily}
                className="text-green-400 hover:underline text-sm font-medium"
              >
                Claim daily free credit &rarr;
              </button>
            )}
            <button
              onClick={() => router.push("/pricing")}
              className="text-purple-400 hover:underline text-sm"
            >
              Upgrade your plan
            </button>
          </div>
        </div>
      )}

      {script && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Generated Script</h2>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  const blob = new Blob([editScript], { type: "text/plain" });
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(blob);
                  a.download = "clipforge-script.txt";
                  a.click();
                  URL.revokeObjectURL(a.href);
                }}
                className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition font-medium"
              >
                Download .txt
              </button>
              <CopyButton text={editScript} label="Copy Script" />
              {editScript !== script && (
                <button
                  onClick={() => setEditScript(script)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-yellow-400 hover:text-yellow-300 transition font-medium"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
          <textarea
            value={editScript}
            onChange={(e) => setEditScript(e.target.value)}
            className="w-full bg-gray-950 text-gray-300 text-sm leading-relaxed font-sans rounded-lg p-4 border border-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y min-h-[200px]"
            spellCheck={false}
          />
        </div>
      )}
    </div>
  );
}
