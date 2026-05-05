import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import ScriptForm from "../components/ScriptForm";
import { generate } from "../lib/api";

function ScriptStats({ text }) {
  const chars = text.length;
  const words = text.split(/\s+/).filter(Boolean).length;
  const duration = Math.round(chars / 4); // ~4 chars/sec avg speaking pace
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
  const [credits, setCredits] = useState(null);
  const [plan, setPlan] = useState("free");
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [stats, setStats] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [lastTopic, setLastTopic] = useState("");
  const [regenerating, setRegenerating] = useState(false);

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
    setCredits(data.credits);
    if (data.topic) setLastTopic(data.topic);
  };

  const handleRegenerate = async () => {
    if (!lastTopic) return;
    setRegenerating(true);
    try {
      const data = await generate.script(lastTopic, selectedTemplate?.id);
      setScript(data.output);
      setCredits(data.credits);
    } catch {
      // credits exhausted
    } finally {
      setRegenerating(false);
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
        <div className="bg-gray-800 px-4 py-2 rounded-lg text-sm">
          Credits:{" "}
          <span className="text-purple-400 font-bold">
            {credits !== null ? credits : "..."}
          </span>
        </div>
      </div>

      {/* Stats */}
      {stats && (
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
            {stats?.total_scripts > 0 && (
              <button
                onClick={() => router.push("/history")}
                className="text-purple-400 hover:underline text-sm"
              >
                Browse your {stats.total_scripts} scripts &rarr;
              </button>
            )}
            <button
              onClick={() => router.push("/pricing")}
              className="text-green-400 hover:underline text-sm"
            >
              Upgrade your plan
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
              <CopyButton text={script} label="Copy Script" />
            </div>
          </div>
          {lastTopic && (
            <p className="text-xs text-gray-500 mb-3">
              Topic: <span className="text-gray-400">{lastTopic}</span>
            </p>
          )}
          <ScriptStats text={script} />
          <div className="prose prose-invert max-w-none">
            <pre className="whitespace-pre-wrap text-gray-300 text-sm leading-relaxed font-sans">
              {script}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
