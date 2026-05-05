import Link from "next/link";
import { useAuth } from "../context/AuthContext";

export default function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-purple-400">
            ClipForge
          </Link>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-gray-300 hover:text-white transition text-sm"
                >
                  Dashboard
                </Link>
                <Link
                  href="/history"
                  className="text-gray-300 hover:text-white transition text-sm"
                >
                  History
                </Link>
                <Link
                  href="/templates"
                  className="text-gray-300 hover:text-white transition text-sm"
                >
                  Templates
                </Link>
                <Link
                  href="/pricing"
                  className="text-gray-300 hover:text-white transition text-sm"
                >
                  Pricing
                </Link>
                <button
                  onClick={logout}
                  className="text-sm text-gray-400 hover:text-white transition"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-gray-300 hover:text-white transition"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="bg-purple-600 hover:bg-purple-500 px-4 py-2 rounded-lg text-sm font-medium transition"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>
      <main>{children}</main>
    </div>
  );
}
