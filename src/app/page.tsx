
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ShoppingBag,
  Utensils,
  Menu as MenuIcon,
  X,
  Plus,
  Check,
  LogOut,
  Loader2,
} from "lucide-react";
import { useSession, signOut } from "@/lib/auth-client";

type AuthUser = {
  name: string;
  role?: string;
};

type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: string;
  category: string;
  imageUrl: string | null;
  available: boolean;
};

const categories = [
  "All",
  "Starters",
  "Main Course",
  "Desserts",
  "Beverages",
];

const images: Record<string, string> = {
  Starters:
    "https://images.unsplash.com/photo-1541014741259-de529411b96a?w=700&q=85",
  "Main Course":
    "https://images.unsplash.com/photo-1547592180-85f173990554?w=700&q=85",
  Desserts:
    "https://images.unsplash.com/photo-1551024506-0bccd828d307?w=700&q=85",
  Beverages:
    "https://images.unsplash.com/photo-1544145945-f90425340c7e?w=700&q=85",
};

function currency(amount: string | number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

export default function HomePage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;
  const isCustomer = currentUser?.role === "customer";
  const isAdmin = currentUser?.role === "admin";

  const [items, setItems] = useState<MenuItem[]>([]);
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [message, setMessage] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [signingOut, setSigningOut] = useState(false);

  const loadMenu = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/menu", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to retrieve menu.");
      }

      const data = await response.json();
      setItems(data);
      setMessage("");
    } catch {
      setMessage("Unable to load the menu. Please refresh the page.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCartCount = useCallback(async () => {
    if (!isCustomer) {
      setCartCount(0);
      return;
    }

    try {
      const response = await fetch("/api/cart", {
        cache: "no-store",
      });

      if (!response.ok) return;

      const data = await response.json();

      setCartCount(
        data.reduce(
          (total: number, item: { quantity: number }) =>
            total + item.quantity,
          0
        )
      );
    } catch {
      // Cart count is supplementary.
    }
  }, [isCustomer]);

  useEffect(() => {
    void loadMenu();
  }, [loadMenu]);

  useEffect(() => {
    if (!isPending) {
      void loadCartCount();
    }
  }, [isPending, loadCartCount]);

  const filteredItems = useMemo(() => {
    if (category === "All") return items;

    return items.filter(
      (item) =>
        item.category.toLowerCase() === category.toLowerCase()
    );
  }, [items, category]);

  async function addToCart(itemId: string) {
    if (!session) {
      router.push("/login");
      return;
    }

    if (!isCustomer) {
      setMessage("Only customer accounts can place orders.");
      return;
    }

    setAddingId(itemId);
    setMessage("");

    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          menuItemId: itemId,
          quantity: 1,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to add item.");
      }

      setAddedId(itemId);
      await loadCartCount();

      window.setTimeout(() => {
        setAddedId((current) =>
          current === itemId ? null : current
        );
      }, 1500);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setAddingId(null);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);

    try {
      await signOut();
      router.replace("/");
      router.refresh();
    } catch {
      setMessage("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* NAVIGATION */}

      <header className="sticky top-0 z-50 bg-[#F8F6F0]/95 backdrop-blur-md border-b border-[#DEDCCF]">
        <div className="max-w-7xl mx-auto px-5 lg:px-10 h-20 flex items-center justify-between">

          <Link href="/" className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-[#173D32] flex items-center justify-center">
              <Utensils size={21} className="text-[#D7A66A]" />
            </div>

            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold tracking-wide">
                MORROW & THYME
              </h1>
              <p className="text-[9px] tracking-[3px] text-[#A77A48]">
                A MODERN DINING EXPERIENCE
              </p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-9 text-sm font-medium">
            <a href="#home" className="hover:text-[#A77A48]">Home</a>
            <a href="#menu" className="hover:text-[#A77A48]">Our Menu</a>
            <a href="#story" className="hover:text-[#A77A48]">Our Story</a>
          </nav>

          <div className="hidden md:flex items-center gap-4">

            {isPending ? (
              <Loader2 className="animate-spin" size={20} />
            ) : session ? (
              <>
                {isCustomer && (
                  <Link href="/cart" className="relative p-2">
                    <ShoppingBag size={21} />

                    {cartCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-[#A77A48] text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px]">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                )}

                <span className="text-sm">
                  Hello, {currentUser?.name?.split(" ")[0]}
                </span>

                <Link
                  href={isAdmin ? "/admin" : "/account/orders"}
                  className="bg-[#173D32] text-white px-5 py-2.5 rounded-full text-sm"
                >
                  {isAdmin ? "Dashboard" : "My Orders"}
                </Link>

                <button
                  onClick={handleSignOut}
                  disabled={signingOut}
                  aria-label="Sign out"
                  className="p-2 text-gray-500 hover:text-red-600"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium">
                  Sign In
                </Link>

                <Link
                  href="/register"
                  className="bg-[#173D32] text-white px-6 py-3 rounded-full text-sm"
                >
                  Join Us
                </Link>
              </>
            )}
          </div>

          <button
            className="md:hidden p-2"
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            {mobileMenu ? <X /> : <MenuIcon />}
          </button>
        </div>

        {mobileMenu && (
          <div className="md:hidden px-6 pb-6 pt-3 border-t border-[#DEDCCF] flex flex-col gap-5">
            <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
            <a href="#menu" onClick={() => setMobileMenu(false)}>Our Menu</a>
            <a href="#story" onClick={() => setMobileMenu(false)}>Our Story</a>

            {session ? (
              <>
                {isCustomer && <Link href="/cart">Shopping Cart</Link>}
                <Link href={isAdmin ? "/admin" : "/account/orders"}>
                  {isAdmin ? "Dashboard" : "My Orders"}
                </Link>
                <button onClick={handleSignOut} className="text-left text-red-700">
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link href="/login">Sign In</Link>
                <Link href="/register">Create Account</Link>
              </>
            )}
          </div>
        )}
      </header>

      {/* HERO */}

      <section
        id="home"
        className="relative min-h-[570px] lg:min-h-[680px] flex items-center overflow-hidden bg-[#142F27]"
      >
        <div className="absolute inset-0">
          <img
            src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1800&q=90"
            alt="Elegant restaurant dining room"
            className="w-full h-full object-cover opacity-40"
          />

          <div className="absolute inset-0 bg-gradient-to-r from-[#10271F] via-[#10271F]/85 to-transparent" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 lg:px-10 py-24 w-full">
          <div className="max-w-2xl">

            <p className="text-[#D7A66A] text-xs tracking-[5px] uppercase font-semibold mb-7">
              A celebration of flavour
            </p>

            <h2 className="text-5xl sm:text-6xl lg:text-7xl font-serif leading-[1.08] text-white mb-7">
              Thoughtful flavours.
              <br />
              <span className="italic text-[#D7A66A]">
                Beautifully served.
              </span>
            </h2>

            <p className="text-white/75 max-w-lg leading-8 text-base sm:text-lg mb-10">
              Discover thoughtfully prepared dishes, exceptional ingredients
              and a dining experience created to be remembered.
            </p>

            <a
              href="#menu"
              className="inline-flex items-center gap-3 bg-[#D7A66A] text-[#173D32] px-8 py-4 rounded-full font-semibold hover:bg-white transition"
            >
              Explore Our Menu
              <ArrowRight size={18} />
            </a>

          </div>
        </div>
      </section>

      {/* STORY */}

      <section id="story" className="py-20 lg:py-28 px-6">
        <div className="max-w-4xl mx-auto text-center">

          <p className="text-[#A77A48] text-xs tracking-[5px] uppercase font-semibold mb-5">
            The Morrow & Thyme experience
          </p>

          <h2 className="font-serif text-4xl sm:text-5xl leading-tight mb-7">
            Every detail makes a difference.
          </h2>

          <p className="text-gray-600 leading-8 max-w-2xl mx-auto">
            We believe great dining begins with thoughtful ingredients
            and ends with unforgettable moments. Every dish is an
            expression of creativity, flavour and care.
          </p>

          <div className="w-16 h-[2px] bg-[#A77A48] mx-auto mt-9" />
        </div>
      </section>

      {/* MENU */}

      <section id="menu" className="bg-[#F0EDE4] py-20 lg:py-28 px-5 lg:px-10">
        <div className="max-w-7xl mx-auto">

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">

            <div>
              <p className="text-[#A77A48] text-xs tracking-[5px] uppercase font-semibold mb-4">
                Fresh from our kitchen
              </p>

              <h2 className="font-serif text-4xl sm:text-5xl">
                Explore our menu
              </h2>

              <p className="text-gray-500 mt-4">
                A selection of flavours crafted with care.
              </p>
            </div>

            <p className="text-sm text-gray-500">
              Discover something delicious.
            </p>
          </div>

          {/* CATEGORY FILTERS */}

          <div className="flex gap-3 overflow-x-auto pb-4 mb-9">
            {categories.map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`whitespace-nowrap px-6 py-3 rounded-full text-sm transition ${
                  category === item
                    ? "bg-[#173D32] text-white"
                    : "bg-white text-[#173D32] hover:bg-[#D7A66A]/30"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {message && (
            <div className="mb-7 p-4 bg-white border border-[#DEDCCF] rounded-lg text-sm">
              {message}
              <button
                onClick={() => setMessage("")}
                className="ml-3 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {loading ? (
            <div className="text-center py-20">
              <Loader2 className="animate-spin mx-auto" size={35} />
              <p className="text-gray-500 mt-4">Loading our menu...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-2xl">
              <Utensils size={36} className="mx-auto text-[#A77A48] mb-4" />

              <h3 className="font-serif text-2xl mb-2">
                {items.length === 0
                  ? "Our menu is being prepared"
                  : "No dishes in this category"}
              </h3>

              <p className="text-gray-500 text-sm">
                Please check back soon.
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-7">

              {filteredItems.map((item) => (
                <article
                  key={item.id}
                  className="group bg-white rounded-2xl overflow-hidden border border-[#E6E1D5] hover:shadow-xl transition duration-300"
                >
                  <div className="relative h-56 overflow-hidden bg-[#E9E4D8]">

                    <img
                      src={
                        item.imageUrl ||
                        images[item.category] ||
                        images["Main Course"]
                      }
                      alt={item.name}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-700"
                    />

                    <span className="absolute top-4 left-4 bg-[#F8F6F0] text-[#173D32] px-4 py-2 rounded-full text-xs font-semibold">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-6">

                    <div className="flex justify-between items-start gap-4 mb-3">
                      <h3 className="font-serif text-2xl leading-tight">
                        {item.name}
                      </h3>

                      <span className="text-[#A77A48] font-semibold whitespace-nowrap">
                        {currency(item.price)}
                      </span>
                    </div>

                    <p className="text-gray-500 text-sm leading-7 min-h-14">
                      {item.description}
                    </p>

                    <div className="border-t border-[#E9E4D8] mt-5 pt-5">
                      <button
                        onClick={() => addToCart(item.id)}
                        disabled={addingId === item.id || !item.available}
                        className="w-full flex items-center justify-center gap-2 rounded-full bg-[#173D32] hover:bg-[#245345] disabled:opacity-60 text-white py-3 text-sm font-medium transition"
                      >
                        {addingId === item.id ? (
                          "Adding..."
                        ) : addedId === item.id ? (
                          <>
                            <Check size={17} />
                            Added to cart
                          </>
                        ) : !item.available ? (
                          "Currently unavailable"
                        ) : (
                          <>
                            <Plus size={17} />
                            {session ? "Add to cart" : "Sign in to order"}
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                </article>
              ))}

            </div>
          )}
        </div>
      </section>

      {/* CALL TO ACTION */}

      <section className="bg-[#173D32] py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">

          <p className="text-[#D7A66A] text-xs tracking-[5px] uppercase mb-5">
            Your table awaits
          </p>

          <h2 className="text-white font-serif text-4xl sm:text-5xl mb-6">
            Good food. Great moments.
          </h2>

          <p className="text-white/70 leading-7 mb-9 max-w-xl mx-auto">
            Explore our menu and discover your next favourite dish.
          </p>

          <a
            href="#menu"
            className="inline-flex items-center gap-3 bg-[#D7A66A] text-[#173D32] px-8 py-4 rounded-full font-semibold hover:bg-white transition"
          >
            Discover the menu
            <ArrowRight size={18} />
          </a>

        </div>
      </section>

      {/* FOOTER */}

      <footer className="bg-[#10271F] text-white/70 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-5">

          <div>
            <h2 className="font-serif text-2xl text-white tracking-wide">
              MORROW & THYME
            </h2>

            <p className="text-[10px] tracking-[3px] text-[#D7A66A] mt-1">
              A MODERN DINING EXPERIENCE
            </p>
          </div>

          <p className="text-xs text-center">
            © {new Date().getFullYear()} Morrow & Thyme. All rights reserved.
          </p>

          <div className="flex gap-6 text-xs">
            <Link href="/login" className="hover:text-[#D7A66A]">
              Sign In
            </Link>

            <Link href="/register" className="hover:text-[#D7A66A]">
              Register
            </Link>
          </div>

        </div>
      </footer>

    </main>
  );
}
