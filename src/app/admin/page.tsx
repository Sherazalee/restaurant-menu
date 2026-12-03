
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Utensils,
  ShoppingBag,
  Clock,
  CheckCircle2,
  LayoutDashboard,
  ArrowRight,
  LogOut,
  Loader2,
  RefreshCw,
  Menu,
  Users,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";

type AuthUser = {
  name: string;
  role?: string;
};

type Order = {
  id: string;
  status: string;
  total: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
};

type MenuItem = {
  id: string;
  name: string;
  available: boolean;
};

export default function AdminDashboard() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const [ordersResponse, menuResponse] = await Promise.all([
        fetch("/api/admin/orders", { cache: "no-store" }),
        fetch("/api/menu", { cache: "no-store" }),
      ]);

      if (!ordersResponse.ok || !menuResponse.ok) {
        throw new Error("Unable to retrieve dashboard information.");
      }

      const ordersData = await ordersResponse.json();
      const menuData = await menuResponse.json();

      setOrders(Array.isArray(ordersData) ? ordersData : []);
      setMenuItems(Array.isArray(menuData) ? menuData : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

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

    void loadDashboard();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadDashboard,
  ]);

  async function handleLogout() {
    setSigningOut(true);

    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out.");
      setSigningOut(false);
    }
  }

  async function refreshDashboard() {
    setRefreshing(true);
    await loadDashboard();
  }

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center">
        <Loader2
          size={38}
          className="animate-spin text-[#173D32]"
        />
        <p className="text-gray-500 mt-4 text-sm">
          Loading administrator dashboard...
        </p>
      </main>
    );
  }

  if (!session || currentUser?.role !== "admin") {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <p className="text-gray-500">Redirecting...</p>
      </main>
    );
  }

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  );

  const completedOrders = orders.filter(
    (order) => order.status === "Completed"
  );

  const stats = [
    {
      title: "Menu Items",
      value: menuItems.length,
      icon: Utensils,
      color: "text-blue-700",
      bg: "bg-blue-50",
    },
    {
      title: "Total Orders",
      value: orders.length,
      icon: ShoppingBag,
      color: "text-purple-700",
      bg: "bg-purple-50",
    },
    {
      title: "Pending Orders",
      value: pendingOrders.length,
      icon: Clock,
      color: "text-amber-700",
      bg: "bg-amber-50",
    },
    {
      title: "Completed Orders",
      value: completedOrders.length,
      icon: CheckCircle2,
      color: "text-green-700",
      bg: "bg-green-50",
    },
  ];

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* SIDEBAR AND HEADER */}

      <div className="flex min-h-screen">

        <aside className="hidden lg:flex w-64 bg-[#10271F] text-white flex-col shrink-0">

          <div className="p-7 border-b border-white/10">
            <h1 className="font-serif text-2xl font-bold">
              MORROW & THYME
            </h1>
            <p className="text-[9px] tracking-[3px] text-[#D7A66A] mt-2">
              ADMINISTRATION
            </p>
          </div>

          <nav className="flex-1 p-5 space-y-2">

            <Link
              href="/admin"
              className="flex items-center gap-3 px-4 py-3 rounded-lg bg-white/10 text-[#D7A66A]"
            >
              <LayoutDashboard size={19} />
              Dashboard
            </Link>

            <Link
              href="/admin/menu"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition"
            >
              <Utensils size={19} />
              Menu Management
            </Link>

            <Link
              href="/admin/orders"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition"
            >
              <ShoppingBag size={19} />
              Order Management
            </Link>

            <Link
              href="/admin/staff"
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition"
            >
              <Users size={19} />
              Staff Management
            </Link>

          </nav>

          <div className="p-5 border-t border-white/10">
            <button
              onClick={handleLogout}
              disabled={signingOut}
              className="flex items-center gap-3 px-4 py-3 w-full rounded-lg hover:bg-white/10 text-white/80"
            >
              <LogOut size={18} />
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>

        </aside>

        <div className="flex-1 min-w-0">

          {/* TOP HEADER */}

          <header className="bg-white border-b border-[#DEDCCF] px-5 lg:px-10 py-5 flex justify-between items-center">

            <div>
              <p className="text-xs text-[#A77A48] tracking-wider uppercase">
                Administration
              </p>

              <h2 className="font-serif text-2xl sm:text-3xl mt-1">
                Dashboard
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden sm:block text-sm text-gray-500">
                {currentUser?.name}
              </span>

              <button
                onClick={refreshDashboard}
                disabled={refreshing}
                className="p-3 border border-[#DEDCCF] rounded-full hover:bg-[#F8F6F0]"
                aria-label="Refresh dashboard"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
              </button>

              <button
                onClick={handleLogout}
                disabled={signingOut}
                className="lg:hidden p-3 border border-[#DEDCCF] rounded-full"
                aria-label="Sign out"
              >
                <LogOut size={17} />
              </button>
            </div>

          </header>

          {/* DASHBOARD CONTENT */}

          <section className="p-5 lg:p-10 max-w-7xl mx-auto">

            <div className="mb-9">
              <h3 className="font-serif text-3xl">
                Welcome back, {currentUser?.name?.split(" ")[0]}.
              </h3>

              <p className="text-gray-500 mt-2 text-sm">
                Here's an overview of your restaurant operations.
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-7 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700"
              >
                {error}
                <button
                  onClick={refreshDashboard}
                  className="ml-3 underline"
                >
                  Retry
                </button>
              </div>
            )}

            {/* STATISTICS */}

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-10">

              {stats.map((stat) => {
                const Icon = stat.icon;

                return (
                  <div
                    key={stat.title}
                    className="bg-white border border-[#E9E4D8] rounded-2xl p-6"
                  >
                    <div className="flex justify-between items-center mb-5">

                      <span className="text-sm text-gray-500">
                        {stat.title}
                      </span>

                      <div className={`w-11 h-11 rounded-xl ${stat.bg} flex items-center justify-center`}>
                        <Icon size={21} className={stat.color} />
                      </div>

                    </div>

                    <p className="text-3xl font-bold">
                      {stat.value}
                    </p>
                  </div>
                );
              })}

            </div>

            {/* QUICK ACTIONS */}

            <h3 className="font-serif text-2xl mb-5">
              Manage your restaurant
            </h3>

            <div className="grid md:grid-cols-2 gap-6 mb-10">

              <Link
                href="/admin/menu"
                className="group bg-white border border-[#E9E4D8] rounded-2xl p-7 hover:shadow-lg transition"
              >

                <div className="w-14 h-14 rounded-xl bg-[#173D32] flex items-center justify-center mb-6">
                  <Utensils size={25} className="text-[#D7A66A]" />
                </div>

                <h4 className="font-serif text-2xl mb-3">
                  Menu Management
                </h4>

                <p className="text-sm text-gray-500 leading-7 mb-6">
                  Add new dishes, update existing menu information,
                  change prices and remove unavailable items.
                </p>

                <span className="flex items-center gap-2 text-sm font-semibold text-[#A77A48]">
                  Manage menu
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition"
                  />
                </span>

              </Link>

              <Link
                href="/admin/orders"
                className="group bg-white border border-[#E9E4D8] rounded-2xl p-7 hover:shadow-lg transition"
              >

                <div className="w-14 h-14 rounded-xl bg-[#173D32] flex items-center justify-center mb-6">
                  <ShoppingBag size={25} className="text-[#D7A66A]" />
                </div>

                <h4 className="font-serif text-2xl mb-3">
                  Order Management
                </h4>

                <p className="text-sm text-gray-500 leading-7 mb-6">
                  Review incoming customer orders, inspect order
                  details and update their completion status.
                </p>

                <span className="flex items-center gap-2 text-sm font-semibold text-[#A77A48]">
                  Manage orders
                  <ArrowRight
                    size={17}
                    className="group-hover:translate-x-1 transition"
                  />
                </span>

              </Link>

            </div>

            {/* RECENT ORDERS */}

            <div className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden">

              <div className="p-6 border-b border-[#E9E4D8] flex justify-between items-center">

                <div>
                  <h3 className="font-serif text-2xl">
                    Recent orders
                  </h3>

                  <p className="text-xs text-gray-500 mt-2">
                    Latest customer activity
                  </p>
                </div>

                <Link
                  href="/admin/orders"
                  className="text-sm text-[#A77A48] font-semibold flex items-center gap-2"
                >
                  View all
                  <ArrowRight size={16} />
                </Link>

              </div>

              {orders.length === 0 ? (
                <div className="p-12 text-center">
                  <ShoppingBag
                    size={35}
                    className="mx-auto text-[#A77A48] mb-4"
                  />

                  <p className="font-serif text-xl">
                    No orders yet
                  </p>

                  <p className="text-sm text-gray-500 mt-2">
                    Customer orders will appear here.
                  </p>
                </div>
              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full text-sm text-left">

                    <thead className="bg-[#F8F6F0] text-gray-500">
                      <tr>
                        <th className="px-6 py-4 font-medium">Order ID</th>
                        <th className="px-6 py-4 font-medium">Customer</th>
                        <th className="px-6 py-4 font-medium">Total</th>
                        <th className="px-6 py-4 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E9E4D8]">

                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>

                          <td className="px-6 py-4 font-medium">
                            {order.id.slice(0, 8)}
                          </td>

                          <td className="px-6 py-4">
                            <p>{order.customerName}</p>
                            <p className="text-xs text-gray-400">
                              {order.customerEmail}
                            </p>
                          </td>

                          <td className="px-6 py-4 font-semibold">
                            {new Intl.NumberFormat("en-PK", {
                              style: "currency",
                              currency: "PKR",
                              maximumFractionDigits: 0,
                            }).format(Number(order.total))}
                          </td>

                          <td className="px-6 py-4">
                            <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                              order.status === "Completed"
                                ? "bg-green-50 text-green-700"
                                : "bg-amber-50 text-amber-700"
                            }`}>
                              {order.status}
                            </span>
                          </td>

                        </tr>
                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </div>

          </section>

          <footer className="px-6 py-7 text-center text-xs text-gray-400 border-t border-[#DEDCCF]">
            © {new Date().getFullYear()} Morrow & Thyme Administration
          </footer>

        </div>
      </div>
    </main>
  );
}
