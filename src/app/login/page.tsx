
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth-client";
import { Eye, EyeOff, ArrowRight, Utensils } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      // STEP 1: Authenticate using Better Auth
      const result = await signIn.email({
        email: email.trim().toLowerCase(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message || "Invalid email or password."
        );
        return;
      }

      // STEP 2: Verify that the browser has an authenticated session
      const sessionResponse = await fetch("/api/auth/get-session", {
        method: "GET",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      if (!sessionResponse.ok) {
        throw new Error(
          `Session verification failed (${sessionResponse.status}). Please try again.`
        );
      }

      const sessionData = await sessionResponse.json();

      if (!sessionData?.user?.id) {
        throw new Error(
          "Your credentials were accepted, but your login session could not be established. Please check your browser cookies and authentication configuration."
        );
      }

      // STEP 3: Redirect according to the actual database role
      const role = sessionData.user.role;

      switch (role) {
        case "admin":
          router.replace("/admin");
          break;

        case "staff":
          router.replace("/staff");
          break;

        case "customer":
          router.replace("/");
          break;

        default:
          throw new Error(
            "Your account has an unrecognised role. Please contact the administrator."
          );
      }

      router.refresh();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md">

        <Link href="/" className="flex items-center justify-center gap-3 mb-10">
          <div className="w-12 h-12 rounded-full bg-[#173D32] flex items-center justify-center">
            <Utensils className="text-[#D7A66A]" size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-serif font-bold text-[#173D32]">
              MORROW & THYME
            </h1>
            <p className="text-[10px] tracking-[4px] text-[#A77A48]">
              A MODERN DINING EXPERIENCE
            </p>
          </div>
        </Link>

        <div className="bg-white rounded-2xl shadow-xl shadow-[#173D32]/5 p-8 sm:p-10 border border-[#E9E4D8]">

          <p className="text-xs tracking-[3px] uppercase text-[#A77A48] font-semibold mb-3">
            Welcome back
          </p>

          <h2 className="text-3xl font-serif text-[#173D32] mb-2">
            Sign in to your account
          </h2>

          <p className="text-sm text-gray-500 mb-8">
            Access your account and enjoy your favourite meals.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-[#173D32] mb-2">
                Email address
              </label>

              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 text-sm outline-none focus:border-[#A77A48] focus:ring-2 focus:ring-[#A77A48]/10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#173D32] mb-2">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 pr-12 text-sm outline-none focus:border-[#A77A48] focus:ring-2 focus:ring-[#A77A48]/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[#173D32] hover:bg-[#245345] disabled:opacity-60 text-white rounded-lg py-3.5 font-medium transition"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={17} />}
            </button>

          </form>

          <div className="relative my-7">
            <div className="border-t border-[#E9E4D8]" />
          </div>

          <p className="text-center text-sm text-gray-600">
            Don't have an account?{" "}
            <Link
              href="/register"
              className="text-[#A77A48] font-semibold hover:underline"
            >
              Create account
            </Link>
          </p>

        </div>

        <p className="text-center text-xs text-gray-400 mt-7">
          MORROW & THYME · A memorable dining experience
        </p>

      </div>
    </main>
  );
}
