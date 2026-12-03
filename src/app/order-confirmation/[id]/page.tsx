
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  ArrowRight,
  ShoppingBag,
  Utensils,
  Loader2,
  PackageCheck,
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

export default function OrderConfirmationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const orderId = params.id;

  const loadOrder = useCallback(async () => {
    if (!orderId) return;

    try {
      const response = await fetch(
        `/api/orders/${encodeURIComponent(orderId)}`,
        {
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to retrieve order.");
      }

      setOrder(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to retrieve order details."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId]);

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

    void loadOrder();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadOrder,
  ]);

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center">
        <Loader2 size={38} className="animate-spin text-[#173D32]" />
        <p className="mt-4 text-sm text-gray-500">
          Retrieving your order...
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

  if (error || !order) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex items-center justify-center px-5">
        <div className="bg-white rounded-2xl border border-[#E9E4D8] p-10 max-w-md text-center">
          <ShoppingBag
            size={42}
            className="mx-auto text-[#A77A48] mb-5"
          />

          <h1 className="font-serif text-3xl mb-3">
            Order not found
          </h1>

          <p className="text-sm text-gray-500 mb-7">
            {error || "We couldn't find this order in your account."}
          </p>

          <Link
            href="/account/orders"
            className="inline-flex items-center gap-2 bg-[#173D32] text-white px-7 py-3 rounded-full"
          >
            View my orders
            <ArrowRight size={17} />
          </Link>
        </div>
      </main>
    );
  }

  const orderDate = new Date(order.createdAt);

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="bg-white border-b border-[#DEDCCF]">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-11 h-11 bg-[#173D32] rounded-full flex items-center justify-center">
              <Utensils size={20} className="text-[#D7A66A]" />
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
        </div>
      </header>

      {/* CONFIRMATION */}

      <section className="max-w-4xl mx-auto px-5 py-14 lg:py-20">

        <div className="bg-white rounded-3xl border border-[#E9E4D8] shadow-sm overflow-hidden">

          {/* SUCCESS MESSAGE */}

          <div className="bg-[#173D32] text-white px-7 py-12 sm:py-16 text-center">

            <div className="w-20 h-20 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-6">
              <CheckCircle2
                size={43}
                className="text-[#D7A66A]"
              />
            </div>

            <p className="text-[#D7A66A] text-xs tracking-[4px] uppercase font-semibold mb-4">
              Order successfully placed
            </p>

            <h2 className="font-serif text-4xl sm:text-5xl mb-5">
              Thank you for your order!
            </h2>

            <p className="text-white/70 text-sm leading-7 max-w-md mx-auto">
              Your order has been received. Our restaurant team
              will review and process your request.
            </p>

          </div>

          {/* ORDER DETAILS */}

          <div className="p-6 sm:p-10">

            <div className="grid sm:grid-cols-2 gap-6 mb-9">

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Order number
                </p>

                <p className="font-semibold text-sm break-all">
                  {order.id}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">
                  Order date
                </p>

                <p className="font-semibold text-sm">
                  {orderDate.toLocaleString("en-PK", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>

            </div>

            {/* STATUS */}

            <div className="rounded-xl bg-[#F8F6F0] border border-[#E9E4D8] p-5 flex items-center gap-4 mb-9">

              <div className="w-12 h-12 rounded-full bg-[#D7A66A]/20 flex items-center justify-center">
                <Clock size={23} className="text-[#A77A48]" />
              </div>

              <div className="flex-1">
                <p className="text-xs text-gray-500 mb-1">
                  Current order status
                </p>

                <p className="font-semibold">
                  {order.status}
                </p>
              </div>

              <span className="bg-[#D7A66A]/20 text-[#8C642F] px-4 py-2 rounded-full text-xs font-semibold">
                {order.status}
              </span>

            </div>

            {/* ORDER ITEMS */}

            <div className="mb-9">

              <h3 className="font-serif text-2xl mb-6">
                Your order details
              </h3>

              <div className="space-y-5">

                {order.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 border-b border-[#E9E4D8] pb-5"
                  >

                    <div>
                      <h4 className="font-medium">
                        {item.itemName}
                      </h4>

                      <p className="text-sm text-gray-500 mt-1">
                        Quantity: {item.quantity} ×{" "}
                        {formatPrice(item.unitPrice)}
                      </p>
                    </div>

                    <p className="font-semibold whitespace-nowrap">
                      {formatPrice(item.lineTotal)}
                    </p>

                  </div>
                ))}

              </div>

            </div>

            {/* TOTAL */}

            <div className="bg-[#F8F6F0] rounded-xl p-6">

              <div className="flex justify-between items-center">
                <span className="font-semibold">
                  Total amount
                </span>

                <span className="font-bold text-2xl text-[#A77A48]">
                  {formatPrice(order.total)}
                </span>
              </div>

            </div>

            {/* NEXT ACTIONS */}

            <div className="grid sm:grid-cols-2 gap-4 mt-9">

              <Link
                href="/account/orders"
                className="flex items-center justify-center gap-2 bg-[#173D32] text-white rounded-full py-4 hover:bg-[#245345] transition"
              >
                <PackageCheck size={18} />
                View my orders
              </Link>

              <Link
                href="/#menu"
                className="flex items-center justify-center gap-2 border border-[#DEDCCF] rounded-full py-4 hover:bg-[#F8F6F0] transition"
              >
                Order more food
                <ArrowRight size={18} />
              </Link>

            </div>

          </div>

        </div>

      </section>

      {/* FOOTER */}

      <footer className="bg-[#10271F] text-white/60 py-8 text-center text-xs">
        © {new Date().getFullYear()} Morrow & Thyme. All rights reserved.
      </footer>

    </main>
  );
}
