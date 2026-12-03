
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  Trash2,
  Minus,
  Plus,
  Utensils,
  Loader2,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: string;
};

type CartItem = {
  id: string;
  menuItemId: string;
  name: string;
  description: string;
  price: string;
  quantity: number;
  imageUrl: string | null;
  available: boolean;
};

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(price);

export default function CartPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [checkingOut, setCheckingOut] = useState(false);

  // ==========================================
  // LOAD CUSTOMER CART
  // ==========================================

  const loadCart = useCallback(async () => {
    try {
      const response = await fetch("/api/cart", {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load shopping cart.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid cart response.");
      }

      setItems(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your shopping cart."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ==========================================
  // AUTHENTICATION AND INITIAL LOADING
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

    void loadCart();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadCart,
  ]);

  // ==========================================
  // CALCULATE CART TOTAL
  // ==========================================

  const subtotal = items.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  );

  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // ==========================================
  // UPDATE ITEM QUANTITY
  // ==========================================

  async function updateQuantity(
    item: CartItem,
    quantity: number
  ) {
    if (quantity < 1 || quantity > 99) return;
    if (updatingId || checkingOut) return;

    setUpdatingId(item.id);
    setError("");

    try {
      const response = await fetch(`/api/cart/${item.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ quantity }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to update quantity.");
      }

      await loadCart();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update cart item."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // ==========================================
  // REMOVE ITEM
  // ==========================================

  async function removeItem(id: string) {
    if (updatingId || checkingOut) return;

    setUpdatingId(id);
    setError("");

    try {
      const response = await fetch(`/api/cart/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Unable to remove item.");
      }

      setItems((current) =>
        current.filter((item) => item.id !== id)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to remove cart item."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  // ==========================================
  // CHECKOUT
  // ==========================================

  async function checkout() {
    if (items.length === 0 || checkingOut || updatingId) {
      return;
    }

    if (items.some((item) => !item.available)) {
      setError(
        "Remove unavailable items before placing your order."
      );
      return;
    }

    setCheckingOut(true);
    setError("");

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Checkout failed.");
      }

      const orderId = data?.order?.orderId;

      if (!orderId) {
        throw new Error(
          "Your order was submitted, but its confirmation could not be retrieved."
        );
      }

      router.push(`/order-confirmation/${orderId}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to place your order."
      );

      setCheckingOut(false);
    }
  }

  // ==========================================
  // LOADING SCREEN
  // ==========================================

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center">
        <Loader2
          className="animate-spin text-[#173D32]"
          size={38}
        />
        <p className="text-gray-500 mt-4 text-sm">
          Loading your shopping cart...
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

  // ==========================================
  // CART INTERFACE
  // ==========================================

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="border-b border-[#DEDCCF] bg-white">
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
            Continue shopping
          </Link>

        </div>
      </header>

      {/* CART CONTENT */}

      <section className="max-w-7xl mx-auto px-5 lg:px-10 py-12 lg:py-16">

        <div className="mb-10">
          <p className="text-[#A77A48] text-xs tracking-[4px] uppercase font-semibold mb-3">
            Your selections
          </p>

          <h2 className="font-serif text-4xl sm:text-5xl">
            Your shopping cart
          </h2>

          <p className="text-gray-500 mt-3">
            Review your selections before placing your order.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* EMPTY CART */}

        {items.length === 0 ? (
          <div className="bg-white border border-[#E9E4D8] rounded-2xl py-20 px-6 text-center">

            <ShoppingBag
              size={50}
              className="mx-auto text-[#A77A48] mb-5"
            />

            <h3 className="font-serif text-3xl mb-3">
              Your cart is empty
            </h3>

            <p className="text-gray-500 mb-8">
              You haven't added anything delicious yet.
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

          <div className="grid lg:grid-cols-[1fr_360px] gap-8 items-start">

            {/* CART ITEMS */}

            <div className="space-y-5">

              {items.map((item) => (

                <article
                  key={item.id}
                  className="bg-white border border-[#E9E4D8] rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row gap-5"
                >

                  {/* IMAGE */}

                  <div className="w-full sm:w-32 h-36 sm:h-32 rounded-xl overflow-hidden bg-[#F0EDE4] shrink-0">

                    <img
                      src={
                        item.imageUrl ||
                        "https://images.unsplash.com/photo-1547592180-85f173990554?w=500&q=80"
                      }
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />

                  </div>

                  {/* DETAILS */}

                  <div className="flex-1 flex flex-col justify-between">

                    <div>
                      <h3 className="font-serif text-2xl">
                        {item.name}
                      </h3>

                      <p className="text-sm text-gray-500 mt-2 line-clamp-2">
                        {item.description}
                      </p>

                      <p className="text-[#A77A48] font-semibold mt-3">
                        {formatPrice(Number(item.price))} each
                      </p>

                      {!item.available && (
                        <p className="text-red-600 text-xs mt-2">
                          Currently unavailable. Remove this item to continue.
                        </p>
                      )}
                    </div>

                    {/* QUANTITY AND SUBTOTAL */}

                    <div className="flex flex-wrap items-center justify-between gap-4 mt-5">

                      <div className="flex items-center border border-[#DEDCCF] rounded-full">

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item, item.quantity - 1)
                          }
                          disabled={
                            updatingId !== null ||
                            checkingOut ||
                            item.quantity <= 1
                          }
                          className="p-2.5 hover:text-[#A77A48] disabled:opacity-40"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={15} />
                        </button>

                        <span className="w-10 text-center text-sm font-semibold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item, item.quantity + 1)
                          }
                          disabled={
                            updatingId !== null ||
                            checkingOut ||
                            item.quantity >= 99
                          }
                          className="p-2.5 hover:text-[#A77A48] disabled:opacity-40"
                          aria-label="Increase quantity"
                        >
                          <Plus size={15} />
                        </button>

                      </div>

                      <div className="flex items-center gap-5">

                        <span className="font-semibold">
                          {formatPrice(
                            Number(item.price) * item.quantity
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          disabled={
                            updatingId !== null || checkingOut
                          }
                          className="text-gray-400 hover:text-red-600 transition disabled:opacity-40"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 size={18} />
                        </button>

                      </div>
                    </div>

                  </div>

                </article>

              ))}

            </div>

            {/* ORDER SUMMARY */}

            <aside className="bg-white border border-[#E9E4D8] rounded-2xl p-7 lg:sticky lg:top-28">

              <h3 className="font-serif text-2xl mb-7">
                Order summary
              </h3>

              <div className="flex justify-between text-sm text-gray-500 mb-4">
                <span>Items ({totalQuantity})</span>
                <span>{formatPrice(subtotal)}</span>
              </div>

              <div className="border-t border-[#E9E4D8] my-5" />

              <div className="flex justify-between items-center mb-7">
                <span className="font-semibold">
                  Order total
                </span>

                <span className="text-xl font-bold text-[#A77A48]">
                  {formatPrice(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={checkout}
                disabled={
                  checkingOut ||
                  items.length === 0 ||
                  items.some((item) => !item.available) ||
                  updatingId !== null
                }
                className="w-full flex items-center justify-center gap-3 bg-[#173D32] hover:bg-[#245345] disabled:opacity-50 text-white py-4 rounded-full font-medium transition"
              >
                {checkingOut ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Placing order...
                  </>
                ) : (
                  <>
                    Place order
                    <ArrowRight size={18} />
                  </>
                )}
              </button>

              <p className="text-xs text-gray-400 text-center mt-5 leading-6">
                Your order will be submitted for restaurant confirmation.
              </p>

            </aside>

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
