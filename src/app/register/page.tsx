
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth-client";
import { Eye, EyeOff, ArrowRight, Utensils } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const result = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (result.error) {
        setError(
          result.error.message || "Unable to create your account."
        );
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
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
            Join our table
          </p>

          <h2 className="text-3xl font-serif text-[#173D32] mb-2">
            Create your account
          </h2>

          <p className="text-sm text-gray-500 mb-8">
            Register to order your favourite dishes.
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-[#173D32] mb-2">
                Full name
              </label>

              <input
                type="text"
                required
                minLength={2}
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 text-sm outline-none focus:border-[#A77A48] focus:ring-2 focus:ring-[#A77A48]/10"
              />
            </div>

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
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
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

            <div>
              <label className="block text-sm font-medium text-[#173D32] mb-2">
                Confirm password
              </label>

              <input
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 text-sm outline-none focus:border-[#A77A48] focus:ring-2 focus:ring-[#A77A48]/10"
              />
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
              {loading ? "Creating account..." : "Create account"}
              {!loading && <ArrowRight size={17} />}
            </button>

          </form>

          <div className="border-t border-[#E9E4D8] my-7" />

          <p className="text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-[#A77A48] font-semibold hover:underline"
            >
              Sign in
            </Link>
          </p>

        </div>

        <p className="text-center text-xs text-gray-400 mt-7">
          MORROW & THYME · The Art of Dining
        </p>

      </div>
    </main>
  );
}
