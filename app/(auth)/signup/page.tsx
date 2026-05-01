"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Something went wrong.");
      setLoading(false);
      return;
    }

    await signIn("credentials", { email, password, redirect: false });
    router.push("/dashboard");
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
          <h1 className="text-2xl font-bold" style={{ color: "var(--text)" }}>Create account</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>Start mastering your coursework</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>
              Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
              style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
              placeholder="Your name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--text)" }}>
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
              style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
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
              minLength={6}
              className="w-full px-3 py-2.5 rounded-lg text-sm outline-none"
              style={{ border: "1px solid var(--border-dark)", background: "var(--bg)", color: "var(--text)" }}
              placeholder="At least 6 characters"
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
            className="w-full py-2.5 rounded-lg text-sm font-semibold text-white"
            style={{ background: loading ? "var(--teal-dark)" : "var(--teal)", opacity: loading ? 0.7 : 1 }}
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-center" style={{ color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <Link href="/signin" style={{ color: "var(--blue)" }} className="font-medium">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
