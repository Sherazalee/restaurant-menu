
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CheckCircle2,
  Package,
  ShoppingBag,
  Utensils,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";

type AuthUser = {
  role?: string;
};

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
  items: OrderItem[];
};

function formatPrice(amount: number | string) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-PK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export default function CustomerOrdersPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  // ==========================================
  // LOAD CUSTOMER ORDERS
  // ==========================================

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/orders", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to retrieve orders.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid order response.");
      }

      setOrders(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your order history."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  useEffect(() => {
    if (isPending) return;

    if (!session) {
      router.replace("/login");
      return;
    }

    if (currentUser?.role !== "customer") {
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

  async function refreshOrders() {
    setRefreshing(true);
    await loadOrders();
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center">
        <Loader2
          size={38}
          className="animate-spin text-[#173D32]"
        />
        <p className="mt-4 text-sm text-gray-500">
          Loading your order history...
        </p>
      </main>
    );
  }

  if (!session || currentUser?.role !== "customer") {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <p className="text-gray-500">Redirecting...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="bg-white border-b border-[#DEDCCF]">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">

          <Link href="/" className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#173D32] rounded-full flex items-center justify-center">
              <Utensils
                size={20}
                className="text-[#D7A66A]"
              />
            </div>

            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold">
                MORROW & THYME
              </h1>

              <p className="text-[9px] tracking-[3px] text-[#A77A48]">
                A MODERN DINING EXPERIENCE
              </p>
            </div>
          </Link>

          <Link
            href="/"
            className="text-sm flex items-center gap-2 hover:text-[#A77A48]"
          >
            <ArrowLeft size={17} />
            Back to restaurant
          </Link>

        </div>
      </header>

      {/* MAIN CONTENT */}

      <section className="max-w-7xl mx-auto px-5 lg:px-10 py-12 lg:py-16">

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-10">

          <div>
            <p className="text-[#A77A48] text-xs tracking-[4px] uppercase font-semibold mb-3">
              Your account
            </p>

            <h2 className="font-serif text-4xl sm:text-5xl">
              My orders
            </h2>

            <p className="text-gray-500 mt-3">
              View and track all your restaurant orders.
            </p>
          </div>

          <button
            onClick={refreshOrders}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 border border-[#DEDCCF] bg-white px-5 py-3 rounded-full text-sm hover:bg-[#F0EDE4] disabled:opacity-50 transition"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh orders
          </button>

        </div>

        {error && (
          <div
            role="alert"
            className="mb-7 bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm"
          >
            {error}
            <button
              onClick={refreshOrders}
              className="ml-3 underline"
            >
              Try again
            </button>
          </div>
        )}

        {/* ORDER STATISTICS */}

        <div className="grid sm:grid-cols-3 gap-5 mb-10">

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-500">
                Total orders
              </span>
              <Package size={21} className="text-[#A77A48]" />
            </div>

            <p className="text-3xl font-bold">
              {orders.length}
            </p>
          </div>

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-500">
                Pending orders
              </span>
              <Clock size={21} className="text-[#A77A48]" />
            </div>

            <p className="text-3xl font-bold">
              {orders.filter(
                (order) => order.status === "Pending"
              ).length}
            </p>
          </div>

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm text-gray-500">
                Completed orders
              </span>
              <CheckCircle2 size={21} className="text-[#A77A48]" />
            </div>

            <p className="text-3xl font-bold">
              {orders.filter(
                (order) => order.status === "Completed"
              ).length}
            </p>
          </div>

        </div>

        {/* EMPTY ORDERS */}

        {orders.length === 0 ? (
          <div className="bg-white border border-[#E9E4D8] rounded-2xl py-20 px-6 text-center">

            <ShoppingBag
              size={50}
              className="mx-auto text-[#A77A48] mb-5"
            />

            <h3 className="font-serif text-3xl mb-3">
              No orders yet
            </h3>

            <p className="text-gray-500 mb-8">
              Your order history will appear here after your first purchase.
            </p>

            <Link
              href="/#menu"
              className="inline-flex items-center gap-3 bg-[#173D32] text-white px-8 py-4 rounded-full hover:bg-[#245345] transition"
            >
              Explore our menu
              <ArrowRight size={17} />
            </Link>

          </div>
        ) : (

          /* ORDER LIST */

          <div className="space-y-6">

            {orders.map((order) => {

              const isCompleted = order.status === "Completed";

              return (
                <article
                  key={order.id}
                  className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden"
                >

                  {/* ORDER HEADER */}

                  <div className="p-6 border-b border-[#E9E4D8] flex flex-col sm:flex-row sm:items-center justify-between gap-4">

                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                        Order number
                      </p>

                      <p className="font-semibold text-sm break-all">
                        {order.id}
                      </p>

                      <p className="text-xs text-gray-500 mt-2">
                        {formatDate(order.createdAt)}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-2 w-fit px-4 py-2 rounded-full text-xs font-semibold ${
                        isCompleted
                          ? "bg-green-50 text-green-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {isCompleted ? (
                        <CheckCircle2 size={15} />
                      ) : (
                        <Clock size={15} />
                      )}

                      {order.status}
                    </span>

                  </div>

                  {/* ORDER ITEMS */}

                  <div className="p-6">

                    <h3 className="font-serif text-xl mb-5">
                      Order items
                    </h3>

                    <div className="space-y-4">

                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-4"
                        >

                          <div>
                            <p className="font-medium text-sm">
                              {item.itemName}
                            </p>

                            <p className="text-xs text-gray-500 mt-1">
                              Quantity: {item.quantity} ×{" "}
                              {formatPrice(item.unitPrice)}
                            </p>
                          </div>

                          <p className="font-semibold text-sm whitespace-nowrap">
                            {formatPrice(item.lineTotal)}
                          </p>

                        </div>
                      ))}

                    </div>

                    {/* ORDER FOOTER */}

                    <div className="border-t border-[#E9E4D8] mt-6 pt-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

                      <div>
                        <p className="text-xs text-gray-500 mb-1">
                          Order total
                        </p>

                        <p className="text-xl font-bold text-[#A77A48]">
                          {formatPrice(order.total)}
                        </p>
                      </div>

                      <Link
                        href={`/order-confirmation/${order.id}`}
                        className="inline-flex items-center gap-2 bg-[#173D32] text-white px-6 py-3 rounded-full text-sm hover:bg-[#245345] transition"
                      >
                        View order
                        <ArrowRight size={16} />
                      </Link>

                    </div>

                  </div>

                </article>
              );
            })}

          </div>
        )}

      </section>

      {/* FOOTER */}

      <footer className="bg-[#10271F] text-white/60 py-8 text-center text-xs">
        © {new Date().getFullYear()} Morrow & Thyme. All rights reserved.
      </footer>

    </main>
  );
}
