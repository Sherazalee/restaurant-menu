
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  X,
  Utensils,
  Loader2,
  RefreshCw,
  Save,
  ImagePlus,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";

type AuthUser = {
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

type MenuForm = {
  name: string;
  description: string;
  price: string;
  category: string;
  imageUrl: string;
  available: boolean;
};

const emptyForm: MenuForm = {
  name: "",
  description: "",
  price: "",
  category: "Main Course",
  imageUrl: "",
  available: true,
};

const categories = [
  "Starters",
  "Main Course",
  "Desserts",
  "Beverages",
];

function formatPrice(price: string | number) {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(Number(price));
}

export default function AdminMenuPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const currentUser = session?.user as AuthUser | undefined;

  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [form, setForm] = useState<MenuForm>(emptyForm);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // LOAD MENU
  // ==========================================

  const loadMenu = useCallback(async () => {
    try {
      const response = await fetch("/api/menu", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to load menu.");
      }

      if (!Array.isArray(data)) {
        throw new Error("Invalid menu response.");
      }

      setItems(data);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load menu."
      );
    } finally {
      setLoading(false);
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

    if (currentUser?.role !== "admin") {
      router.replace("/");
      return;
    }

    void loadMenu();
  }, [
    isPending,
    session,
    currentUser?.role,
    router,
    loadMenu,
  ]);

  // ==========================================
  // OPEN ADD FORM
  // ==========================================

  function openAddForm() {
    setEditingItem(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  // ==========================================
  // OPEN EDIT FORM
  // ==========================================

  function openEditForm(item: MenuItem) {
    setEditingItem(item);

    setForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      category: item.category,
      imageUrl: item.imageUrl || "",
      available: item.available,
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  // ==========================================
  // FORM INPUT HANDLING
  // ==========================================

  function updateForm<K extends keyof MenuForm>(
    field: K,
    value: MenuForm[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // ==========================================
  // SAVE MENU ITEM
  // ==========================================

  async function saveItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    const price = Number(form.price);

    if (!form.name.trim() || form.name.trim().length < 2) {
      setError("Please enter a valid food name.");
      return;
    }

    if (!form.description.trim()) {
      setError("Please enter a food description.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      setError("Please enter a valid price.");
      return;
    }

    if (price > 10000000) {
      setError("The price is too high.");
      return;
    }

    if (!categories.includes(form.category)) {
      setError("Please select a valid category.");
      return;
    }

    if (form.imageUrl.trim()) {
      try {
        const url = new URL(form.imageUrl.trim());

        if (!["http:", "https:"].includes(url.protocol)) {
          throw new Error();
        }
      } catch {
        setError("Please enter a valid image URL.");
        return;
      }
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: price.toFixed(2),
        category: form.category,
        imageUrl: form.imageUrl.trim() || null,
        available: form.available,
      };

      const isEditing = Boolean(editingItem);

      const response = await fetch(
        isEditing
          ? `/api/menu/${editingItem!.id}`
          : "/api/menu",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(
          data?.error || "Unable to save menu item."
        );
      }

      setSuccess(
        isEditing
          ? "Menu item updated successfully."
          : "New menu item added successfully."
      );

      setModalOpen(false);
      setEditingItem(null);
      setForm(emptyForm);

      await loadMenu();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save menu item."
      );
    } finally {
      setSaving(false);
    }
  }

  // ==========================================
  // DELETE MENU ITEM
  // ==========================================

  async function deleteItem(item: MenuItem) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${item.name}"?`
    );

    if (!confirmed) return;

    setDeletingId(item.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/menu/${item.id}`, {
        method: "DELETE",
      });

      const data = response.status === 204
        ? null
        : await response.json();

      if (!response.ok) {
        throw new Error(
          data?.error || "Unable to delete menu item."
        );
      }

      setItems((previous) =>
        previous.filter((current) => current.id !== item.id)
      );

      setSuccess(`${item.name} deleted successfully.`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete item."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ==========================================
  // AUTH LOADING
  // ==========================================

  if (isPending || loading) {
    return (
      <main className="min-h-screen bg-[#F8F6F0] flex flex-col items-center justify-center">
        <Loader2
          size={38}
          className="animate-spin text-[#173D32]"
        />
        <p className="mt-4 text-sm text-gray-500">
          Loading menu management...
        </p>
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

  // ==========================================
  // MAIN INTERFACE
  // ==========================================

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#173D32]">

      {/* HEADER */}

      <header className="bg-white border-b border-[#DEDCCF]">
        <div className="max-w-7xl mx-auto px-5 lg:px-10 h-20 flex items-center justify-between">

          <div className="flex items-center gap-4">
            <Link
              href="/admin"
              className="p-2.5 rounded-full border border-[#DEDCCF] hover:bg-[#F8F6F0]"
            >
              <ArrowLeft size={18} />
            </Link>

            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-bold">
                MORROW & THYME
              </h1>
              <p className="text-[9px] tracking-[3px] text-[#A77A48]">
                MENU MANAGEMENT
              </p>
            </div>
          </div>

          <Link
            href="/admin/orders"
            className="text-sm font-medium hover:text-[#A77A48]"
          >
            Orders
          </Link>

        </div>
      </header>

      {/* CONTENT */}

      <section className="max-w-7xl mx-auto px-5 lg:px-10 py-12">

        {/* PAGE TITLE */}

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 mb-9">

          <div>
            <p className="text-[#A77A48] text-xs tracking-[4px] uppercase font-semibold mb-3">
              Restaurant administration
            </p>

            <h2 className="font-serif text-4xl sm:text-5xl">
              Menu management
            </h2>

            <p className="text-gray-500 mt-3 text-sm">
              Manage your restaurant's food items and prices.
            </p>
          </div>

          <div className="flex gap-3">

            <button
              onClick={() => {
                setLoading(true);
                void loadMenu();
              }}
              className="p-3 border border-[#DEDCCF] rounded-full bg-white hover:bg-[#F0EDE4]"
              aria-label="Refresh menu"
            >
              <RefreshCw size={18} />
            </button>

            <button
              onClick={openAddForm}
              className="flex items-center justify-center gap-2 bg-[#173D32] text-white px-6 py-3.5 rounded-full hover:bg-[#245345] transition text-sm font-medium"
            >
              <Plus size={18} />
              Add menu item
            </button>

          </div>

        </div>

        {/* MESSAGES */}

        {error && (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm"
          >
            {error}
            <button
              onClick={() => setError("")}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-6 bg-green-50 border border-green-200 text-green-700 p-4 rounded-xl text-sm"
          >
            {success}
            <button
              onClick={() => setSuccess("")}
              className="ml-3 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* STATISTICS */}

        <div className="grid sm:grid-cols-3 gap-5 mb-9">

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <p className="text-sm text-gray-500 mb-3">
              Total menu items
            </p>
            <p className="text-3xl font-bold">{items.length}</p>
          </div>

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <p className="text-sm text-gray-500 mb-3">
              Available items
            </p>
            <p className="text-3xl font-bold">
              {items.filter((item) => item.available).length}
            </p>
          </div>

          <div className="bg-white border border-[#E9E4D8] rounded-2xl p-6">
            <p className="text-sm text-gray-500 mb-3">
              Unavailable items
            </p>
            <p className="text-3xl font-bold">
              {items.filter((item) => !item.available).length}
            </p>
          </div>

        </div>

        {/* MENU TABLE */}

        <div className="bg-white border border-[#E9E4D8] rounded-2xl overflow-hidden">

          <div className="p-6 border-b border-[#E9E4D8]">
            <h3 className="font-serif text-2xl">
              Restaurant menu
            </h3>
            <p className="text-xs text-gray-500 mt-2">
              All dishes currently stored in the database.
            </p>
          </div>

          {items.length === 0 ? (
            <div className="py-20 px-6 text-center">
              <Utensils
                size={42}
                className="mx-auto text-[#A77A48] mb-5"
              />

              <h3 className="font-serif text-2xl mb-3">
                Your menu is empty
              </h3>

              <p className="text-sm text-gray-500 mb-7">
                Add your first dish to get started.
              </p>

              <button
                onClick={openAddForm}
                className="bg-[#173D32] text-white px-7 py-3 rounded-full"
              >
                Add first item
              </button>
            </div>
          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-sm text-left">

                <thead className="bg-[#F8F6F0] text-gray-500">
                  <tr>
                    <th className="px-6 py-4 font-medium">Food item</th>
                    <th className="px-6 py-4 font-medium">Category</th>
                    <th className="px-6 py-4 font-medium">Price</th>
                    <th className="px-6 py-4 font-medium">Availability</th>
                    <th className="px-6 py-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E9E4D8]">

                  {items.map((item) => (

                    <tr key={item.id}>

                      <td className="px-6 py-5 min-w-[240px]">
                        <div className="flex items-center gap-4">

                          <div className="w-14 h-14 rounded-xl bg-[#F0EDE4] overflow-hidden shrink-0">
                            {item.imageUrl ? (
                              <img
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center">
                                <Utensils size={20} className="text-[#A77A48]" />
                              </div>
                            )}
                          </div>

                          <div>
                            <p className="font-semibold">
                              {item.name}
                            </p>
                            <p className="text-xs text-gray-400 mt-1 max-w-[220px] truncate">
                              {item.description}
                            </p>
                          </div>

                        </div>
                      </td>

                      <td className="px-6 py-5 text-gray-600">
                        {item.category}
                      </td>

                      <td className="px-6 py-5 font-semibold">
                        {formatPrice(item.price)}
                      </td>

                      <td className="px-6 py-5">
                        <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                          item.available
                            ? "bg-green-50 text-green-700"
                            : "bg-red-50 text-red-700"
                        }`}>
                          {item.available ? "Available" : "Unavailable"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">

                          <button
                            onClick={() => openEditForm(item)}
                            className="p-2.5 rounded-lg border border-[#DEDCCF] hover:bg-[#F0EDE4]"
                            aria-label={`Edit ${item.name}`}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            onClick={() => deleteItem(item)}
                            disabled={deletingId === item.id}
                            className="p-2.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            aria-label={`Delete ${item.name}`}
                          >
                            {deletingId === item.id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>

                        </div>
                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </div>

      </section>

      {/* ADD / EDIT MODAL */}

      {modalOpen && (

        <div
          className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >

          <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">

            <div className="p-6 border-b border-[#E9E4D8] flex justify-between items-center">

              <div>
                <h3 className="font-serif text-2xl">
                  {editingItem ? "Edit menu item" : "Add new dish"}
                </h3>

                <p className="text-xs text-gray-500 mt-2">
                  Enter the food item's information below.
                </p>
              </div>

              <button
                onClick={() => setModalOpen(false)}
                disabled={saving}
                className="p-2 rounded-full hover:bg-[#F0EDE4]"
                aria-label="Close form"
              >
                <X size={20} />
              </button>

            </div>

            <form onSubmit={saveItem} className="p-6 space-y-5">

              <div>
                <label className="block text-sm font-medium mb-2">
                  Food name *
                </label>

                <input
                  type="text"
                  required
                  maxLength={150}
                  value={form.name}
                  onChange={(e) => updateForm("name", e.target.value)}
                  placeholder="e.g. Grilled Chicken"
                  className="w-full border border-[#DEDCCF] rounded-lg px-4 py-3 outline-none focus:border-[#A77A48]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  Description *
                </label>

                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={form.description}
                  onChange={(e) => updateForm("description", e.target.value)}
                  placeholder="Describe the dish..."
                  className="w-full border border-[#DEDCCF] rounded-lg px-4 py-3 outline-none focus:border-[#A77A48] resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-5">

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Price (PKR) *
                  </label>

                  <input
                    type="number"
                    required
                    min="0.01"
                    max="10000000"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => updateForm("price", e.target.value)}
                    placeholder="1500"
                    className="w-full border border-[#DEDCCF] rounded-lg px-4 py-3 outline-none focus:border-[#A77A48]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Category *
                  </label>

                  <select
                    required
                    value={form.category}
                    onChange={(e) => updateForm("category", e.target.value)}
                    className="w-full border border-[#DEDCCF] rounded-lg px-4 py-3 bg-white outline-none focus:border-[#A77A48]"
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

              </div>

              <div>
                <label className="block text-sm font-medium mb-2">
                  <span className="inline-flex items-center gap-2">
                    <ImagePlus size={16} />
                    Food image URL
                  </span>
                </label>

                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => updateForm("imageUrl", e.target.value)}
                  placeholder="https://example.com/food.jpg"
                  className="w-full border border-[#DEDCCF] rounded-lg px-4 py-3 outline-none focus:border-[#A77A48]"
                />

                <p className="text-xs text-gray-400 mt-2">
                  Use a publicly accessible image URL.
                </p>
              </div>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.available}
                  onChange={(e) => updateForm("available", e.target.checked)}
                  className="w-4 h-4 accent-[#173D32]"
                />

                <span className="text-sm font-medium">
                  This item is currently available
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm"
                >
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-3">

                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="flex-1 border border-[#DEDCCF] rounded-full py-3 text-sm font-medium"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 bg-[#173D32] text-white rounded-full py-3 text-sm font-medium hover:bg-[#245345] disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={17} />
                      {editingItem ? "Save changes" : "Add dish"}
                    </>
                  )}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </main>
  );
}
