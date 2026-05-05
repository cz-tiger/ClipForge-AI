import Link from "next/link";

export default function Home() {
  return (
    <div>
      <section className="max-w-4xl mx-auto px-4 pt-32 pb-20 text-center">
        <h1 className="text-5xl font-bold mb-6">
          AI-Powered{" "}
          <span className="text-purple-400">Short Video Scripts</span>
        </h1>
        <p className="text-lg text-gray-400 mb-10 max-w-2xl mx-auto">
          Generate viral short video scripts in seconds. Hook your audience in 3
          seconds, deliver value, and grow your channel.
        </p>
        <Link
          href="/register"
          className="inline-block bg-purple-600 hover:bg-purple-500 px-8 py-4 rounded-xl text-lg font-medium transition"
        >
          Start Free
        </Link>
        <div className="mt-8 text-sm text-gray-500">
          Free plan: 3 credits &middot; No credit card required
        </div>
      </section>

      <section className="max-5xl mx-auto px-4 pb-32">
        <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <div className="text-2xl mb-3">🎯</div>
            <h3 className="font-semibold mb-2">3-Second Hook</h3>
            <p className="text-sm text-gray-400">
              Every script starts with a proven hook pattern that stops the
              scroll.
            </p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <div className="text-2xl mb-3">⚡</div>
            <h3 className="font-semibold mb-2">One-Click Generate</h3>
            <p className="text-sm text-gray-400">
              Type a topic, get a complete script ready to film in seconds.
            </p>
          </div>
          <div className="bg-gray-900 rounded-xl p-6 border border-gray-800">
            <div className="text-2xl mb-3">📈</div>
            <h3 className="font-semibold mb-2">High Conversion</h3>
            <p className="text-sm text-gray-400">
              Structured for retention, engagement, and call-to-action.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
