"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { formatOrderStatus } from "@/lib/order-status";

const ORDER_STATUSES = ["pending", "paid", "shipped", "delivered"] as const;

type Order = {
  id: string;
  customer_name: string;
  customer_email: string;
  total_amount: number;
  status: string;
  created_at: string;
};

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  image_url: string | null;
  is_active: boolean;
  category_id: string;
  created_at: string;
  categories: { name: string } | { name: string }[] | null;
};

type ProductForm = {
  name: string;
  description: string;
  price: string;
  stock: string;
  image_url: string;
  category_id: string;
};

const initialProductForm: ProductForm = {
  name: "",
  description: "",
  price: "",
  stock: "",
  image_url: "",
  category_id: "",
};

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(dateString));
}

function getCategoryName(categories: Product["categories"]) {
  if (!categories) return "—";
  if (Array.isArray(categories)) return categories[0]?.name ?? "—";
  return categories.name;
}

function formatPriceTry(price: number) {
  return `₺${price.toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<"orders" | "products">("orders");

  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [productForm, setProductForm] = useState<ProductForm>(initialProductForm);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<ProductForm>(initialProductForm);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const adminFetch = useCallback(async (url: string, options: RequestInit = {}) => {
    const response = await fetch(url, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = (await response.json()) as Record<string, unknown> & {
      error?: string;
    };

    if (!response.ok) {
      if (response.status === 401) {
        setIsAuthenticated(false);
        router.push("/giris");
      }
      throw new Error(data.error ?? "İşlem başarısız.");
    }

    return data;
  }, [router]);

  const loadOrders = useCallback(async () => {
    const data = (await adminFetch("/api/admin/orders")) as { orders: Order[] };
    setOrders(data.orders);
  }, [adminFetch]);

  const loadProducts = useCallback(async () => {
    const data = (await adminFetch("/api/admin/products")) as {
      products: Product[];
    };
    setProducts(data.products);
  }, [adminFetch]);

  const loadCategories = useCallback(async () => {
    const data = (await adminFetch("/api/admin/categories")) as {
      categories: Category[];
    };
    setCategories(data.categories);
    setProductForm((prev) =>
      prev.category_id ? prev : { ...prev, category_id: data.categories[0]?.id ?? "" },
    );
  }, [adminFetch]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([loadOrders(), loadProducts(), loadCategories()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Veriler yüklenemedi.");
    } finally {
      setLoading(false);
    }
  }, [loadOrders, loadProducts, loadCategories]);

  useEffect(() => {
    async function checkAuth() {
      try {
        const response = await fetch("/api/admin/me", { credentials: "include" });
        if (!response.ok) {
          router.push("/giris");
          return;
        }
        setIsAuthenticated(true);
      } catch {
        router.push("/giris");
      } finally {
        setIsCheckingAuth(false);
      }
    }

    void checkAuth();
  }, [router]);

  useEffect(() => {
    if (isAuthenticated) {
      void loadData();
    }
  }, [isAuthenticated, loadData]);

  async function handleLogout() {
    await fetch("/api/admin/logout", {
      method: "POST",
      credentials: "include",
    });
    setIsAuthenticated(false);
    setOrders([]);
    setProducts([]);
    router.push("/giris");
  }

  async function handleStatusChange(orderId: string, status: string) {
    setError(null);
    try {
      await adminFetch("/api/admin/orders", {
        method: "PATCH",
        body: JSON.stringify({ orderId, status }),
      });
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status } : order,
        ),
      );
      setSuccess("Sipariş durumu güncellendi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Güncelleme başarısız.");
    }
  }

  async function handleAddProduct(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const price = parseFloat(productForm.price);
    const stock = parseInt(productForm.stock, 10);

    if (!productForm.name.trim()) {
      setError("Ürün adı gerekli.");
      return;
    }

    if (Number.isNaN(price) || price < 0) {
      setError("Geçerli fiyat girin.");
      return;
    }

    if (Number.isNaN(stock) || stock < 0) {
      setError("Geçerli stok girin.");
      return;
    }

    if (!productForm.category_id) {
      setError("Kategori seçin.");
      return;
    }

    try {
      await adminFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({
          name: productForm.name.trim(),
          description: productForm.description.trim(),
          price,
          stock,
          image_url: productForm.image_url.trim() || null,
          category_id: productForm.category_id,
        }),
      });

      setProductForm({
        ...initialProductForm,
        category_id: categories[0]?.id ?? "",
      });
      setSuccess("Ürün eklendi.");
      await loadProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ürün eklenemedi.");
    }
  }

  async function handleToggleActive(product: Product) {
    setError(null);
    try {
      await adminFetch(`/api/admin/products/${product.id}`, {
        method: "PATCH",
        body: JSON.stringify({ is_active: !product.is_active }),
      });
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_active: !p.is_active } : p,
        ),
      );
      setSuccess(
        product.is_active ? "Ürün pasif yapıldı." : "Ürün aktif yapıldı.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Güncelleme başarısız.");
    }
  }

  function openEditModal(product: Product) {
    setError(null);
    setSuccess(null);
    setEditingProductId(product.id);
    setEditForm({
      name: product.name,
      description: product.description ?? "",
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url ?? "",
      category_id: product.category_id,
    });
  }

  function closeEditModal() {
    setEditingProductId(null);
    setEditForm(initialProductForm);
    setIsSavingEdit(false);
  }

  async function handleEditProduct(event: React.FormEvent) {
    event.preventDefault();
    if (!editingProductId) return;

    setError(null);
    setSuccess(null);

    const price = parseFloat(editForm.price);
    const stock = parseInt(editForm.stock, 10);

    if (!editForm.name.trim()) {
      setError("Ürün adı gerekli.");
      return;
    }

    if (Number.isNaN(price) || price < 0) {
      setError("Geçerli fiyat girin.");
      return;
    }

    if (Number.isNaN(stock) || stock < 0) {
      setError("Geçerli stok girin.");
      return;
    }

    if (!editForm.category_id) {
      setError("Kategori seçin.");
      return;
    }

    setIsSavingEdit(true);
    try {
      const data = (await adminFetch(`/api/admin/products/${editingProductId}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name.trim(),
          description: editForm.description.trim(),
          price,
          stock,
          image_url: editForm.image_url.trim() || null,
          category_id: editForm.category_id,
        }),
      })) as { product: Product };

      setProducts((prev) =>
        prev.map((p) => (p.id === editingProductId ? data.product : p)),
      );
      setSuccess("Ürün güncellendi.");
      closeEditModal();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ürün güncellenemedi.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleDeleteProduct(product: Product) {
    const confirmed = window.confirm(
      `"${product.name}" ürününü silmek istediğinize emin misiniz?`,
    );
    if (!confirmed) return;

    setError(null);
    try {
      await adminFetch(`/api/admin/products/${product.id}`, {
        method: "DELETE",
      });
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setSuccess("Ürün silindi.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Silme başarısız.");
    }
  }

  if (isCheckingAuth) {
    return (
      <div className="flex min-h-full items-center justify-center bg-white px-6 py-16">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-full bg-white text-black">
      <header className="border-b border-neutral-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <h1 className="text-lg font-light tracking-tight">Admin Paneli</h1>
          <button
            type="button"
            onClick={handleLogout}
            className="text-xs uppercase tracking-[0.15em] text-neutral-500 hover:text-black"
          >
            Çıkış
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">
        <div className="flex gap-4 border-b border-neutral-200">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={`pb-3 text-xs font-medium uppercase tracking-[0.2em] ${
              activeTab === "orders"
                ? "border-b-2 border-black text-black"
                : "text-neutral-400"
            }`}
          >
            Siparişler
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("products")}
            className={`pb-3 text-xs font-medium uppercase tracking-[0.2em] ${
              activeTab === "products"
                ? "border-b-2 border-black text-black"
                : "text-neutral-400"
            }`}
          >
            Ürünler
          </button>
        </div>

        {error && (
          <p className="mt-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {success && (
          <p className="mt-6 border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </p>
        )}

        {loading ? (
          <p className="mt-10 text-sm text-neutral-500">Yükleniyor...</p>
        ) : activeTab === "orders" ? (
          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 text-xs uppercase tracking-[0.15em] text-neutral-500">
                  <th className="pb-3 pr-4">Sipariş No</th>
                  <th className="pb-3 pr-4">Müşteri</th>
                  <th className="pb-3 pr-4">E-posta</th>
                  <th className="pb-3 pr-4">Tutar</th>
                  <th className="pb-3 pr-4">Durum</th>
                  <th className="pb-3">Tarih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-neutral-400">
                      Henüz sipariş yok.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id}>
                      <td className="py-4 pr-4 font-mono text-xs">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </td>
                      <td className="py-4 pr-4">{order.customer_name}</td>
                      <td className="py-4 pr-4 text-neutral-600">
                        {order.customer_email}
                      </td>
                      <td className="py-4 pr-4 font-medium">
                        {formatPriceTry(order.total_amount)}
                      </td>
                      <td className="py-4 pr-4">
                        <select
                          value={order.status}
                          onChange={(e) =>
                            void handleStatusChange(order.id, e.target.value)
                          }
                          className="border border-neutral-300 px-2 py-1 text-xs outline-none focus:border-black"
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {formatOrderStatus(status)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4 text-neutral-500">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-8 space-y-12">
            <section className="border border-neutral-200 p-6">
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Yeni Ürün Ekle
              </h2>
              <form
                onSubmit={handleAddProduct}
                className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label className="text-xs text-neutral-500">İsim</label>
                  <input
                    type="text"
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-neutral-500">Açıklama</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className="mt-1 w-full resize-none border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-500">Fiyat</label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                      ₺
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={productForm.price}
                      onChange={(e) =>
                        setProductForm((p) => ({ ...p, price: e.target.value }))
                      }
                      className="w-full border border-neutral-300 py-2 pl-8 pr-4 text-sm outline-none focus:border-black"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-neutral-500">Stok</label>
                  <input
                    type="number"
                    min="0"
                    value={productForm.stock}
                    onChange={(e) =>
                      setProductForm((p) => ({ ...p, stock: e.target.value }))
                    }
                    className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-500">Resim URL</label>
                  <input
                    type="url"
                    value={productForm.image_url}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        image_url: e.target.value,
                      }))
                    }
                    className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="text-xs text-neutral-500">Kategori</label>
                  <select
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm((p) => ({
                        ...p,
                        category_id: e.target.value,
                      }))
                    }
                    className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  >
                    <option value="">Seçin</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="submit"
                    className="border border-black bg-black px-8 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800"
                  >
                    Ürün Ekle
                  </button>
                </div>
              </form>
            </section>

            <section>
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Mevcut Ürünler
              </h2>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-neutral-200 text-xs uppercase tracking-[0.15em] text-neutral-500">
                      <th className="pb-3 pr-4">Ürün</th>
                      <th className="pb-3 pr-4">Kategori</th>
                      <th className="pb-3 pr-4">Fiyat (₺)</th>
                      <th className="pb-3 pr-4">Stok</th>
                      <th className="pb-3 pr-4">Durum</th>
                      <th className="pb-3">İşlemler</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-neutral-400">
                          Henüz ürün yok.
                        </td>
                      </tr>
                    ) : (
                      products.map((product) => (
                        <tr key={product.id}>
                          <td className="py-4 pr-4">
                            <p className="font-medium">{product.name}</p>
                            <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
                              {product.description || "—"}
                            </p>
                          </td>
                          <td className="py-4 pr-4">
                            {getCategoryName(product.categories)}
                          </td>
                          <td className="py-4 pr-4">
                            {formatPriceTry(product.price)}
                          </td>
                          <td className="py-4 pr-4">{product.stock}</td>
                          <td className="py-4 pr-4">
                            <span
                              className={`text-xs uppercase tracking-wider ${
                                product.is_active
                                  ? "text-green-700"
                                  : "text-neutral-400"
                              }`}
                            >
                              {product.is_active ? "Aktif" : "Pasif"}
                            </span>
                          </td>
                          <td className="py-4">
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(product)}
                                className="border border-neutral-300 px-3 py-1 text-xs hover:border-black"
                              >
                                Düzenle
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleToggleActive(product)}
                                className="border border-neutral-300 px-3 py-1 text-xs hover:border-black"
                              >
                                {product.is_active ? "Pasif Yap" : "Aktif Yap"}
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(product)}
                                className="border border-red-200 px-3 py-1 text-xs text-red-600 hover:border-red-400"
                              >
                                Sil
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      {editingProductId && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeEditModal}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto bg-white p-6 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
              Ürünü Düzenle
            </h2>
            <form
              onSubmit={handleEditProduct}
              className="mt-6 grid grid-cols-1 gap-4"
            >
              <div>
                <label className="text-xs text-neutral-500">İsim</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="text-xs text-neutral-500">Açıklama</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      description: e.target.value,
                    }))
                  }
                  className="mt-1 w-full resize-none border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-neutral-500">Fiyat</label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-neutral-500">
                      ₺
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.price}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, price: e.target.value }))
                      }
                      className="w-full border border-neutral-300 py-2 pl-8 pr-4 text-sm outline-none focus:border-black"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-neutral-500">Stok</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.stock}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, stock: e.target.value }))
                    }
                    className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-neutral-500">Resim URL</label>
                <input
                  type="url"
                  value={editForm.image_url}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      image_url: e.target.value,
                    }))
                  }
                  className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="text-xs text-neutral-500">Kategori</label>
                <select
                  value={editForm.category_id}
                  onChange={(e) =>
                    setEditForm((p) => ({
                      ...p,
                      category_id: e.target.value,
                    }))
                  }
                  className="mt-1 w-full border border-neutral-300 px-4 py-2 text-sm outline-none focus:border-black"
                >
                  <option value="">Seçin</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="border border-black bg-black px-6 py-2 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-50"
                >
                  {isSavingEdit ? "Kaydediliyor..." : "Kaydet"}
                </button>
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={isSavingEdit}
                  className="border border-neutral-300 px-6 py-2 text-xs font-medium uppercase tracking-[0.15em] hover:border-black disabled:opacity-50"
                >
                  İptal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
