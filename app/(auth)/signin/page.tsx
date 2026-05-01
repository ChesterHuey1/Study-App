"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await signIn("credentials", {
      email,
      password,
      redirect: false,
    });

    setLoading(false);
    if (res?.error) {
      setError("Incorrect email or password.");
    } else {
      router.push("/dashboard");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg-subtle)" }}>
      <div
        className="w-full max-w-sm bg-white rounded-2xl p-8"
        style={{ border: "1px solid var(--border)" }}
      >
        <div className="mb-8">
          <div className="w-10 h-10 rounded-xl mb-4 flex items-center justify-center" style={{ background: "var(--teal)" }}>
            <span className="text-white font-bold text-lg">S</span>
          </div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Welcome back</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Sign in to continue studying</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-all"
              style={{
                border: "1px solid var(--border-dark)",
                background: "var(--bg)",
                color: "var(--text)",
              }}
              placeholder="you@university.edu"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
              style={{
                border: "1px solid var(--border-dark)",
                background: "var(--bg)",
                color: "var(--text)",
              }}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm rounded-lg px-3 py-2" style={{ background: "var(--red-light)", color: "var(--red)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg text-sm font-semibold text-white transition-opacity"
            style={{ background: loading ? "var(--teal-dark)" : "var(--teal)", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="mt-6 text-sm text-center" style={{ color: "var(--text-muted)" }}>
          No account?{" "}
          <Link href="/signup" style={{ color: "var(--blue)" }} className="font-medium">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
