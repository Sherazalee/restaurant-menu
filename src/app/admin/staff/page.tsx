
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Users,
  UserPlus,
  RefreshCw,
  Loader2,
  LogOut,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";

type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
};

type AuthUser = {
  name: string;
  role?: string;
};

export default function StaffManagementPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const currentUser = session?.user as AuthUser | undefined;

  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD STAFF
  // ==========================================

  const loadStaff = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/staff", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load staff accounts.");
      }

      setStaff(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve staff."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================
  // AUTHORIZATION
  // ==========================================

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (currentUser?.role !== "admin") {
      router.replace("/");
      return;
    }

    void loadStaff();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadStaff,
  ]);

  // ==========================================
  // CREATE STAFF ACCOUNT
  // ==========================================

  async function createStaff(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (name.trim().length < 2) {
      setError("Please enter a valid staff name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/admin/staff", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to create staff account.");
      }

      setSuccess(
        `Staff account for ${data.staff.name} created successfully.`
      );

      setName("");
      setEmail("");
      setPassword("");

      await loadStaff();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to create staff account."
      );
    } finally {
      setCreating(false);
    }
  }

  // ==========================================
  // REFRESH
  // ==========================================

  async function refreshStaff() {
    setRefreshing(true);
    await loadStaff();
  }

  // ==========================================
  // LOGOUT
  // ==========================================

  async function logout() {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out.");
    }
  }

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <Loader2
          size={38}
          className="animate-spin text-[#173D32]"
        />
      </main>
    );
  }

  if (!session || currentUser?.role !== "admin") {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        Redirecting...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="bg-[#10271F] text-white px-5 sm:px-10 py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-4">

          <div>
            <p className="text-[#D7A66A] text-xs tracking-[3px] uppercase">
              MORROW & THYME
            </p>

            <h1 className="font-serif text-2xl sm:text-3xl mt-2">
              Staff Management
            </h1>

            <p className="text-white/60 text-sm mt-2">
              Administrator: {currentUser.name}
            </p>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 border border-white/20 rounded-lg px-4 py-3 text-sm hover:bg-white/10"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Sign out</span>
          </button>

        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 sm:px-10 py-9">

        {/* NAVIGATION */}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <Link
            href="/admin"
            className="flex items-center gap-2 text-sm text-[#A77A48] font-semibold"
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </Link>

          <button
            onClick={refreshStaff}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-[#E9E4D8] rounded-xl text-sm hover:bg-gray-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh staff
          </button>

        </div>

        {/* NOTIFICATIONS */}

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 p-4 rounded-xl bg-green-50 text-green-700 border border-green-200 text-sm"
          >
            {success}
          </div>
        )}

        {/* SUMMARY */}

        <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6 mb-8 flex items-center justify-between">

          <div>
            <p className="text-sm text-gray-500">
              Registered staff members
            </p>

            <p className="text-3xl font-bold mt-2">
              {staff.length}
            </p>
          </div>

          <div className="w-14 h-14 rounded-xl bg-[#F8F6F0] flex items-center justify-center">
            <Users size={26} className="text-[#A77A48]" />
          </div>

        </div>

        {/* CREATE STAFF */}

        <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6 sm:p-8 mb-9">

          <div className="flex items-center gap-3 mb-7">

            <div className="w-12 h-12 rounded-xl bg-[#173D32] flex items-center justify-center">
              <UserPlus size={23} className="text-[#D7A66A]" />
            </div>

            <div>
              <h2 className="font-serif text-2xl">
                Add New Staff Member
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Create an account with order-management permissions.
              </p>
            </div>

          </div>

          <form onSubmit={createStaff} className="space-y-5">

            <div className="grid sm:grid-cols-2 gap-5">

              <div>
                <label className="block text-sm font-medium mb-2">
                  Staff full name
                </label>

                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Enter full name"
                  className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 text-sm outline-none focus:border-[#A77A48]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Email address
                </label>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="staff@example.com"
                  className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 text-sm outline-none focus:border-[#A77A48]"
                />
              </div>

            </div>

            <div className="max-w-xl">

              <label className="block text-sm font-medium mb-2">
                Initial password
              </label>

              <div className="relative">

                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Create an initial password"
                  className="w-full rounded-lg border border-[#DEDCCF] bg-[#FBFAF7] px-4 py-3 pr-12 text-sm outline-none focus:border-[#A77A48]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>

              </div>

              <p className="text-xs text-gray-400 mt-2">
                The staff member can use this password to sign in.
              </p>

            </div>

            <div className="bg-[#F8F6F0] rounded-xl p-4 flex gap-3">

              <ShieldCheck
                size={21}
                className="text-[#A77A48] shrink-0"
              />

              <div>
                <p className="text-sm font-semibold">
                  Staff permissions
                </p>

                <p className="text-xs text-gray-500 mt-1 leading-6">
                  Staff can view customer orders, mark orders as
                  completed and cancel orders with a mandatory reason.
                  They cannot access menu management or staff management.
                </p>
              </div>

            </div>

            <button
              type="submit"
              disabled={creating}
              className="flex items-center justify-center gap-2 bg-[#173D32] text-white px-7 py-3.5 rounded-xl text-sm font-semibold hover:bg-[#10271F] disabled:opacity-50 transition"
            >
              {creating ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <UserPlus size={18} />
              )}

              {creating ? "Creating account..." : "Create Staff Account"}
            </button>

          </form>

        </div>

        {/* STAFF LIST */}

        <div className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden">

          <div className="p-6 border-b border-[#E9E4D8]">
            <h2 className="font-serif text-2xl">
              Existing Staff Members
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Staff accounts registered by the administrator.
            </p>
          </div>

          {staff.length === 0 ? (

            <div className="p-12 text-center">

              <Users
                size={40}
                className="mx-auto text-[#A77A48] mb-4"
              />

              <h3 className="font-serif text-xl">
                No staff accounts yet
              </h3>

              <p className="text-sm text-gray-500 mt-2">
                Use the form above to create your first staff account.
              </p>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead className="bg-[#F8F6F0] text-gray-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">Name</th>
                    <th className="px-6 py-4 font-medium">Email</th>
                    <th className="px-6 py-4 font-medium">Role</th>
                    <th className="px-6 py-4 font-medium">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E9E4D8]">

                  {staff.map((member) => (

                    <tr key={member.id}>

                      <td className="px-6 py-4 font-semibold">
                        {member.name}
                      </td>

                      <td className="px-6 py-4 text-gray-600">
                        {member.email}
                      </td>

                      <td className="px-6 py-4">
                        <span className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 rounded-full px-3 py-1.5 text-xs font-semibold">
                          <ShieldCheck size={14} />
                          Staff
                        </span>
                      </td>

                      <td className="px-6 py-4 text-gray-500">
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </section>

      <footer className="border-t border-[#DEDCCF] py-7 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Morrow & Thyme Administration
      </footer>

    </main>
  );
}
