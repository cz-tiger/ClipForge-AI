import { useState, useEffect } from "react";
import { useRouter } from "next/router";
import { useAuth } from "../context/AuthContext";
import ScriptForm from "../components/ScriptForm";

export default function Dashboard() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [script, setScript] = useState(null);
  const [credits, setCredits] = useState(3);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-16 pb-20">
      <div className="flex items-center justify-between mb-10">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="bg-gray-800 px-4 py-2 rounded-lg text-sm">
          Credits: <span className="text-purple-400 font-bold">{credits}</span>
        </div>
      </div>

      <div className="bg-gray-900 rounded-xl p-6 border border-gray-800 mb-8">
        <h2 className="text-lg font-semibold mb-4">Generate Script</h2>
        <ScriptForm onGenerated={setScript} />
      </div>

      {credits <= 0 && (
        <div className="bg-yellow-900/30 border border-yellow-700 rounded-xl p-4 mb-8 text-center">
          <p className="text-yellow-300 mb-2">You&apos;re out of credits!</p>
          <button
            onClick={() => router.push("/pricing")}
            className="text-purple-400 hover:underline text-sm"
          >
            Upgrade your plan →
          </button>
        </div>
      )}

      {script && (
        <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
          <h2 className="text-lg font-semibold mb-4">Generated Script</h2>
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
