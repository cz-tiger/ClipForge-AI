import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import ScriptForm from "../components/ScriptForm";
import { generate } from "../lib/api";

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
    <div className="flex gap-3 text-xs text-gray-500">
      <span>{chars} characters</span>
      <span>{words} words</span>
      <span>~{label} video</span>
    </div>
  );
}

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
  const [stats, setStats] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [lastTopic, setLastTopic] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [nextFreeIn, setNextFreeIn] = useState(0);
  const [countdown, setCountdown] = useState("");

  // Countdown ticker
  useEffect(() => {
    if (nextFreeIn <= 0) { setCountdown(""); return; }
    const tick = () => {
      const h = Math.floor(nextFreeIn / 3600);
      const m = Math.floor((nextFreeIn % 3600) / 60);
      setCountdown(`${h}h ${m}m`);
    };
    tick();
    const id = setInterval(() => {
      setNextFreeIn((prev) => {
        if (prev <= 1) { setCountdown(""); return 0; }
        const nv = prev - 1;
        const h = Math.floor(nv / 3600);
        const m = Math.floor((nv % 3600) / 60);
        setCountdown(`${h}h ${m}m`);
        return nv;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [nextFreeIn > 0]);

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
        const eligible = data.can_claim_daily;

        // Auto-claim if eligible
        if (eligible) {
          try {
            const claimRes = await genApi.claimDaily();
            setCredits(claimRes.credits);
            setNextFreeIn(claimRes.next_free_in_seconds);
            setCanClaimDaily(false);
          } catch {
            // Auto-claim failed — keep canClaimDaily true for fallback button
          }
        } else {
          setNextFreeIn(data.next_free_in_seconds || 0);
          setCanClaimDaily(false);
        }

        const tmpls = await tmplApi.list();
        setTemplates(tmpls);

        const statsData = await genApi.stats();
        setStats(statsData);
      } catch {
        // Backend may not be running
      }
    })();
  }, [user]);

  const handleGenerated = (data) => {
    setScript(data.output);
    setEditScript(data.output);
    setCredits(data.credits);
    if (data.topic) setLastTopic(data.topic);
  };

  const handleRegenerate = async () => {
    if (!lastTopic) return;
    setRegenerating(true);
    try {
      const data = await generate.script(lastTopic, selectedTemplate?.id);
      setScript(data.output);
      setEditScript(data.output);
      setCredits(data.credits);
    } catch {
      // credits exhausted
    } finally {
      setRegenerating(false);
    }
  };

  const handleClaimDaily = async () => {
    setClaiming(true);
    try {
      const data = await generate.claimDaily();
      setCredits(data.credits);
      setCanClaimDaily(false);
      setNextFreeIn(data.next_free_in_seconds);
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
          {plan === "free" && countdown && (
            <div className="text-xs text-gray-500">
              Next free credit in <span className="text-gray-400">{countdown}</span>
            </div>
          )}
          {canClaimDaily && plan === "free" && (
            <button
              onClick={handleClaimDaily}
              disabled={claiming}
              className="text-xs px-3 py-2 rounded-lg bg-green-600 hover:bg-green-500 disabled:bg-gray-700 disabled:text-gray-500 text-white font-medium transition"
            >
              {claiming ? "Claiming..." : "+1 Free Credit"}
            </button>
          )}
        </div>
      </div>

      {/* Stats / Onboarding */}
      {stats && stats.total_scripts > 0 ? (
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-center">
            <div className="text-2xl font-bold text-purple-400">{stats.total_scripts}</div>
            <div className="text-xs text-gray-500 mt-1">Scripts Generated</div>
          </div>
          <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 text-center">
            <div className="text-2xl font-bold text-yellow-400">{stats.favorited}</div>
            <div className="text-xs text-gray-500 mt-1">Favorited</div>
          </div>
        </div>
      ) : stats && (
        <div className="bg-gradient-to-r from-purple-900/40 to-gray-900 rounded-xl p-6 border border-purple-800/50 mb-8 text-center">
          <h2 className="text-lg font-semibold text-purple-300 mb-2">
            Welcome to ClipForge!
          </h2>
          <p className="text-sm text-gray-400 mb-4">
            Generate your first viral short video script in seconds.
            Choose a template below, enter a topic, and let AI do the rest.
          </p>
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
            <span className="flex items-center gap-1">1. Pick a template</span>
            <span className="text-gray-700">&rarr;</span>
            <span className="flex items-center gap-1">2. Enter a topic</span>
            <span className="text-gray-700">&rarr;</span>
            <span className="flex items-center gap-1">3. Generate &amp; copy</span>
          </div>
        </div>
      )}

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
            {[...templates].sort((a, b) => b.use_count - a.use_count).map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedTemplate(t)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  selectedTemplate?.id === t.id
                    ? "bg-purple-600 text-white"
                    : "bg-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                {t.name}
                {t.use_count > 0 && (
                  <span className={`text-[10px] ${selectedTemplate?.id === t.id ? "text-purple-300" : "text-gray-600"}`}>
                    {t.use_count}
                  </span>
                )}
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
          <div className="flex items-center justify-center gap-4">
            {canClaimDaily && (
              <button
                onClick={handleClaimDaily}
                className="text-green-400 hover:underline text-sm font-medium"
              >
                Claim daily free credit
              </button>
            )}
            {stats?.total_scripts > 0 && (
              <button
                onClick={() => router.push("/history")}
                className="text-purple-400 hover:underline text-sm"
              >
                Browse your {stats.total_scripts} scripts
              </button>
            )}
            <button
              onClick={() => router.push("/pricing")}
              className="text-purple-400 hover:underline text-sm"
            >
              Upgrade plan
            </button>
          </div>
        </div>
      )}

      {script && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Generated Script</h2>
            <div className="flex items-center gap-2">
              {lastTopic && (
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="text-xs px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 disabled:bg-gray-800/50 disabled:text-gray-600 text-gray-400 hover:text-white transition font-medium"
                >
                  {regenerating ? "Regenerating..." : "Regenerate"}
                </button>
              )}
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
                Download
              </button>
              <CopyButton text={editScript} label="Copy" />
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
          {lastTopic && (
            <p className="text-xs text-gray-500 mb-3">
              Topic: <span className="text-gray-400">{lastTopic}</span>
            </p>
          )}
          <ScriptStats text={editScript} />
          <div className="mt-3">
            <textarea
              value={editScript}
              onChange={(e) => setEditScript(e.target.value)}
              className="w-full bg-gray-950 text-gray-300 text-sm leading-relaxed font-sans rounded-lg p-4 border border-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y min-h-[200px]"
              spellCheck={false}
            />
          </div>
        </div>
      )}
    </div>
  );
}
