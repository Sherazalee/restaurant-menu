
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
  XCircle,
  Ban,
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
  cancellationReason: string | null;
  cancelledBy: string | null;
  items: OrderItem[];
};

type AuthUser = {
  name: string;
  role?: string;
};

type Filter = "All" | "Pending" | "Completed" | "Cancelled";

const filters: Filter[] = [
  "All",
  "Pending",
  "Completed",
  "Cancelled",
];

const currency = (amount: string | number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(amount));

export default function StaffDashboard() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [filter, setFilter] = useState<Filter>("All");

  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD ORDERS
  // ==========================================

  const loadOrders = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/orders", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to retrieve orders.");
      }

      setOrders(Array.isArray(data) ? data : []);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve orders."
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

    if (currentUser?.role !== "staff") {
      router.replace(
        currentUser?.role === "admin" ? "/admin" : "/"
      );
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

  // ==========================================
  // UPDATE ORDER STATUS
  // ==========================================

  async function updateOrder(
    id: string,
    status: "Completed" | "Cancelled",
    reason?: string
  ) {
    setUpdatingId(id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/admin/orders/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          status === "Cancelled"
            ? { status, reason }
            : { status }
        ),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update order.");
      }

      setSuccess(
        status === "Completed"
          ? `Order ${id.slice(0, 8)} marked as completed.`
          : `Order ${id.slice(0, 8)} cancelled successfully.`
      );

      setCancelOrderId(null);
      setCancelReason("");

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

  // ==========================================
  // CANCEL ORDER
  // ==========================================

  function submitCancellation() {
    if (!cancelOrderId) return;

    const reason = cancelReason.trim();

    if (reason.length < 5) {
      setError("Please provide a cancellation reason of at least 5 characters.");
      return;
    }

    if (reason.length > 500) {
      setError("Cancellation reason cannot exceed 500 characters.");
      return;
    }

    void updateOrder(cancelOrderId, "Cancelled", reason);
  }

  // ==========================================
  // SIGN OUT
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

  // ==========================================
  // REFRESH
  // ==========================================

  function refreshOrders() {
    setRefreshing(true);
    void loadOrders();
  }

  // ==========================================
  // LOADING
  // ==========================================

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        <div className="text-center">
          <Loader2
            size={38}
            className="animate-spin text-[#173D32] mx-auto"
          />
          <p className="text-sm text-gray-500 mt-4">
            Loading staff dashboard...
          </p>
        </div>
      </main>
    );
  }

  if (!session || currentUser?.role !== "staff") {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center">
        Redirecting...
      </main>
    );
  }

  // ==========================================
  // STATISTICS
  // ==========================================

  const pendingOrders = orders.filter(
    (order) => order.status === "Pending"
  );

  const completedOrders = orders.filter(
    (order) => order.status === "Completed"
  );

  const cancelledOrders = orders.filter(
    (order) => order.status === "Cancelled"
  );

  const visibleOrders =
    filter === "All"
      ? orders
      : orders.filter((order) => order.status === filter);

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="bg-[#10271F] text-white px-5 sm:px-10 py-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">

          <div>
            <p className="text-[#D7A66A] text-xs tracking-[3px] uppercase">
              MORROW & THYME
            </p>

            <h1 className="font-serif text-2xl sm:text-3xl mt-2">
              Staff Dashboard
            </h1>

            <p className="text-white/60 text-sm mt-2">
              Welcome, {currentUser.name}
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

        {/* PAGE ACTIONS */}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <div>
            <h2 className="font-serif text-3xl">
              Order Operations
            </h2>

            <p className="text-sm text-gray-500 mt-2">
              Review customer orders and manage their status.
            </p>
          </div>

          <button
            onClick={refreshOrders}
            disabled={refreshing || updatingId !== null}
            className="flex items-center gap-2 px-5 py-3 bg-white border border-[#E9E4D8] rounded-xl text-sm hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh orders
          </button>

        </div>

        {/* NOTIFICATIONS */}

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-50 text-red-700 border border-red-200 text-sm flex justify-between gap-3"
          >
            {error}

            <button
              onClick={() => setError("")}
              className="font-semibold underline shrink-0"
            >
              Dismiss
            </button>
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

        {/* STATISTICS */}

        <div className="grid sm:grid-cols-3 gap-5 mb-9">

          <div className="bg-white rounded-2xl border border-[#E9E4D8] p-6">
            <div className="flex justify-between">
              <p className="text-sm text-gray-500">Pending Orders</p>
              <Clock className="text-amber-600" size={21} />
            </div>

            <p className="text-3xl font-bold mt-5">
              {pendingOrders.length}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E9E4D8] p-6">
            <div className="flex justify-between">
              <p className="text-sm text-gray-500">Completed Orders</p>
              <CheckCircle2 className="text-green-700" size={21} />
            </div>

            <p className="text-3xl font-bold mt-5">
              {completedOrders.length}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#E9E4D8] p-6">
            <div className="flex justify-between">
              <p className="text-sm text-gray-500">Cancelled Orders</p>
              <XCircle className="text-red-600" size={21} />
            </div>

            <p className="text-3xl font-bold mt-5">
              {cancelledOrders.length}
            </p>
          </div>

        </div>

        {/* FILTERS */}

        <div className="bg-white border border-[#E9E4D8] rounded-xl p-3 flex flex-wrap gap-2 mb-7">

          {filters.map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`px-5 py-2.5 rounded-lg text-sm font-medium transition ${
                filter === item
                  ? "bg-[#173D32] text-white"
                  : "text-gray-600 hover:bg-[#F8F6F0]"
              }`}
            >
              {item}
              {item === "Pending" && (
                <span className="ml-2 text-xs">
                  ({pendingOrders.length})
                </span>
              )}
            </button>
          ))}

        </div>

        {/* ORDER LIST */}

        <div className="space-y-6">

          {visibleOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E9E4D8] p-14 text-center">
              <ShoppingBag
                size={42}
                className="mx-auto text-[#A77A48] mb-5"
              />

              <h3 className="font-serif text-2xl">
                No orders found
              </h3>

              <p className="text-sm text-gray-500 mt-3">
                There are no orders in this category.
              </p>
            </div>
          ) : (

            visibleOrders.map((order) => (

              <article
                key={order.id}
                className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden shadow-sm"
              >

                {/* ORDER HEADER */}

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
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {order.status}
                  </span>

                </div>

                {/* ORDER BODY */}

                <div className="p-5 sm:p-7">

                  {/* CUSTOMER */}

                  <div className="flex items-center gap-3 mb-6">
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

                  {/* ITEMS */}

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

                  {/* CANCELLATION INFORMATION */}

                  {order.status === "Cancelled" && (
                    <div className="mt-6 p-4 rounded-xl bg-red-50 border border-red-100">

                      <div className="flex items-center gap-2 text-red-700 font-semibold text-sm">
                        <Ban size={17} />
                        Cancellation details
                      </div>

                      <p className="text-sm text-red-800 mt-3">
                        <strong>Reason:</strong>{" "}
                        {order.cancellationReason || "No reason recorded."}
                      </p>

                      {order.cancelledBy && (
                        <p className="text-xs text-red-600 mt-2">
                          Cancelled by account ID: {order.cancelledBy}
                        </p>
                      )}

                    </div>
                  )}

                  {/* TOTAL AND ACTIONS */}

                  <div className="flex flex-wrap justify-between items-center gap-4 mt-7 pt-5 border-t border-[#E9E4D8]">

                    <div>
                      <p className="text-xs text-gray-500">
                        Order Total
                      </p>

                      <p className="font-bold text-2xl mt-1">
                        {currency(order.total)}
                      </p>
                    </div>

                    {order.status === "Pending" ? (

                      <div className="flex flex-wrap gap-3">

                        <button
                          onClick={() => {
                            setError("");
                            setSuccess("");
                            setCancelReason("");
                            setCancelOrderId(order.id);
                          }}
                          disabled={updatingId !== null}
                          className="flex items-center gap-2 border border-red-200 text-red-700 px-5 py-3 rounded-xl text-sm font-semibold hover:bg-red-50 disabled:opacity-50"
                        >
                          <XCircle size={17} />
                          Cancel Order
                        </button>

                        <button
                          onClick={() =>
                            updateOrder(order.id, "Completed")
                          }
                          disabled={updatingId !== null}
                          className="flex items-center gap-2 bg-[#173D32] text-white px-5 py-3 rounded-xl text-sm font-semibold hover:bg-[#10271F] disabled:opacity-50"
                        >
                          {updatingId === order.id ? (
                            <Loader2 size={17} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={17} />
                          )}

                          Mark Completed
                        </button>

                      </div>

                    ) : (

                      <div className={`flex items-center gap-2 text-sm font-semibold ${
                        order.status === "Completed"
                          ? "text-green-700"
                          : "text-red-700"
                      }`}>
                        {order.status === "Completed" ? (
                          <CheckCircle2 size={18} />
                        ) : (
                          <XCircle size={18} />
                        )}

                        {order.status}
                      </div>

                    )}

                  </div>

                </div>

              </article>

            ))

          )}

        </div>

      </section>

      {/* CANCELLATION MODAL */}

      {cancelOrderId && (

        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">

            <div className="p-6 border-b border-[#E9E4D8] flex justify-between items-center">

              <div>
                <p className="text-xs tracking-[2px] text-red-600 uppercase font-semibold">
                  Order cancellation
                </p>

                <h3 className="font-serif text-2xl mt-2">
                  Cancel this order?
                </h3>
              </div>

              <button
                onClick={() => {
                  setCancelOrderId(null);
                  setCancelReason("");
                  setError("");
                }}
                disabled={updatingId !== null}
                className="p-2 rounded-full hover:bg-gray-100"
                aria-label="Close cancellation dialog"
              >
                <XCircle size={21} />
              </button>

            </div>

            <div className="p-6">

              <p className="text-sm text-gray-500 mb-5">
                You must provide a reason before cancelling this order.
                This information will be saved for administrator review.
              </p>

              <label className="block text-sm font-semibold mb-2">
                Cancellation reason *
              </label>

              <textarea
                value={cancelReason}
                onChange={(event) => setCancelReason(event.target.value)}
                rows={4}
                maxLength={500}
                placeholder="Explain why this order needs to be cancelled..."
                className="w-full border border-[#DEDCCF] rounded-xl p-4 text-sm outline-none focus:border-[#A77A48] resize-none"
              />

              <p className="text-xs text-gray-400 text-right mt-2">
                {cancelReason.length}/500 characters
              </p>

              {error && (
                <p role="alert" className="text-sm text-red-600 mt-3">
                  {error}
                </p>
              )}

              <div className="flex gap-3 mt-6">

                <button
                  onClick={() => {
                    setCancelOrderId(null);
                    setCancelReason("");
                    setError("");
                  }}
                  disabled={updatingId !== null}
                  className="flex-1 border border-[#DEDCCF] rounded-xl py-3 text-sm font-semibold"
                >
                  Go Back
                </button>

                <button
                  onClick={submitCancellation}
                  disabled={
                    updatingId !== null ||
                    cancelReason.trim().length < 5
                  }
                  className="flex-1 flex items-center justify-center gap-2 bg-red-700 text-white rounded-xl py-3 text-sm font-semibold hover:bg-red-800 disabled:opacity-50"
                >
                  {updatingId === cancelOrderId ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <XCircle size={17} />
                  )}

                  Confirm Cancellation
                </button>

              </div>

            </div>

          </div>

        </div>

      )}

      <footer className="border-t border-[#DEDCCF] py-7 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Morrow & Thyme · Staff Operations
      </footer>

    </main>
  );
}
