
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  LogOut,
  RefreshCw,
  ShoppingBag,
  User,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";

type OrderItem = {
  id: string;
  itemName: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

type Order = {
  id: string;
  status: string;
  total: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
};

type AuthUser = {
  name: string;
  role?: string;
};

const currency = (amount: string | number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(amount));

export default function AdminOrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/orders", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve orders.");
      }

      const data = await response.json();

      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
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

    void loadOrders();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadOrders,
  ]);

  async function completeOrder(id: string) {
    const confirmed = window.confirm(
      "Are you sure you want to mark this order as completed?"
    );

    if (!confirmed) return;

    setUpdatingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          status: "Completed",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update order.");
      }

      setSuccess(`Order ${id.slice(0, 8)} completed successfully.`);

      await loadOrders();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update order."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  async function logout() {
    try {
      await signOut();
      router.replace("/login");
      router.refresh();
    } catch {
      setError("Unable to sign out.");
    }
  }

  function refresh() {
    setRefreshing(true);
    void loadOrders();
  }

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <Loader2 className="animate-spin text-[#173D32]" size={36} />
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

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  );

  const completedOrders = orders.filter(
    (order) => order.status === "Completed"
  );

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      <header className="bg-[#10271F] text-white px-5 sm:px-10 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">

          <div>
            <p className="text-[#D7A66A] text-xs tracking-[3px] uppercase">
              MORROW & THYME
            </p>

            <h1 className="font-serif text-2xl sm:text-3xl mt-2">
              Order Management
            </h1>

            <p className="text-white/60 text-sm mt-2">
              Administrator: {currentUser?.name}
            </p>
          </div>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-sm border border-white/20 rounded-lg px-4 py-3 hover:bg-white/10"
          >
            <LogOut size={17} />
            <span className="hidden sm:inline">Sign out</span>
          </button>

        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 sm:px-10 py-9">

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <Link
            href="/admin"
            className="flex items-center gap-2 text-sm text-[#A77A48] font-semibold"
          >
            <ArrowLeft size={17} />
            Back to dashboard
          </Link>

          <button
            onClick={refresh}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-[#E9E4D8] rounded-xl text-sm hover:bg-gray-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh orders
          </button>

        </div>

        <div className="grid sm:grid-cols-3 gap-5 mb-9">

          {[
            {
              label: "Total Orders",
              value: orders.length,
              icon: ShoppingBag,
            },
            {
              label: "Pending Orders",
              value: pendingOrders.length,
              icon: Clock,
            },
            {
              label: "Completed Orders",
              value: completedOrders.length,
              icon: CheckCircle2,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="bg-white rounded-2xl border border-[#E9E4D8] p-6"
              >
                <div className="flex justify-between items-center">
                  <p className="text-sm text-gray-500">
                    {stat.label}
                  </p>

                  <Icon size={21} className="text-[#A77A48]" />
                </div>

                <p className="text-3xl font-bold mt-5">
                  {stat.value}
                </p>
              </div>
            );
          })}

        </div>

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

        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="font-serif text-2xl">
              Customer Orders
            </h2>

            <p className="text-sm text-gray-500 mt-1">
              Review incoming orders and update their completion status.
            </p>
          </div>
        </div>

        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E9E4D8] p-14 text-center">
            <ShoppingBag
              size={42}
              className="mx-auto text-[#A77A48] mb-5"
            />

            <h3 className="font-serif text-2xl">
              No orders found
            </h3>

            <p className="text-gray-500 text-sm mt-3">
              Customer orders will appear here after checkout.
            </p>
          </div>
        ) : (

          <div className="space-y-6">

            {orders.map((order) => (

              <article
                key={order.id}
                className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden shadow-sm"
              >

                <div className="p-5 sm:p-7 border-b border-[#E9E4D8] flex flex-wrap justify-between items-center gap-4">

                  <div>
                    <p className="text-xs text-gray-400 uppercase tracking-wider">
                      Order Reference
                    </p>

                    <h3 className="font-semibold text-lg mt-1">
                      #{order.id.slice(0, 8)}
                    </h3>

                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <span
                    className={`px-4 py-2 rounded-full text-xs font-bold ${
                      order.status === "Completed"
                        ? "bg-green-50 text-green-700"
                        : order.status === "Pending"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {order.status}
                  </span>

                </div>

                <div className="p-5 sm:p-7">

                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-11 h-11 rounded-full bg-[#F8F6F0] flex items-center justify-center">
                      <User size={20} className="text-[#A77A48]" />
                    </div>

                    <div>
                      <p className="font-semibold">
                        {order.customerName}
                      </p>

                      <p className="text-xs text-gray-500">
                        {order.customerEmail}
                      </p>
                    </div>
                  </div>

                  <h4 className="font-serif text-lg mb-4">
                    Ordered Items
                  </h4>

                  <div className="space-y-3">

                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap justify-between items-center gap-3 border-b border-dashed border-[#E9E4D8] pb-3"
                      >
                        <div>
                          <p className="font-medium text-sm">
                            {item.itemName}
                          </p>

                          <p className="text-xs text-gray-500 mt-1">
                            {currency(item.unitPrice)} × {item.quantity}
                          </p>
                        </div>

                        <p className="font-semibold text-sm">
                          {currency(item.lineTotal)}
                        </p>
                      </div>
                    ))}

                  </div>

                  <div className="flex flex-wrap justify-between items-center gap-4 mt-6 pt-5 border-t border-[#E9E4D8]">

                    <div>
                      <p className="text-xs text-gray-500">
                        Order Total
                      </p>

                      <p className="font-bold text-2xl mt-1">
                        {currency(order.total)}
                      </p>
                    </div>

                    {order.status === "Pending" ? (
                      <button
                        onClick={() => completeOrder(order.id)}
                        disabled={updatingId !== null}
                        className="flex items-center gap-2 bg-[#173D32] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-[#10271F] disabled:opacity-50 transition"
                      >
                        {updatingId === order.id ? (
                          <Loader2 size={17} className="animate-spin" />
                        ) : (
                          <CheckCircle2 size={17} />
                        )}

                        Mark Completed
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 text-green-700 text-sm font-semibold">
                        <CheckCircle2 size={18} />
                        Order completed
                      </div>
                    )}

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

      </section>

      <footer className="border-t border-[#DEDCCF] py-7 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Morrow & Thyme Administration
      </footer>

    </main>
  );
}
