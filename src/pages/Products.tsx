import { useEffect, useMemo, useState } from "react";
import DataTable, { type Column, type SortDirection } from "../components/DataTable";
import ProductForm from "../components/ProductForm";
import { productsApi } from "../api/products";
import { useFetch } from "../hooks/useFetch";
import type { Product } from "../types";

export default function Products() {
    const { data, loading, error } = useFetch<Product[]>(() => productsApi.list(), []);

    const [products, setProducts] = useState<Product[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState<Product | null>(null);

    // Поиск и сортировка
    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] = useState<string | null>(null);
    const [sortDir, setSortDir] = useState<SortDirection>(null);

    useEffect(() => {
        if (data) setProducts(data);
    }, [data]);

    // Фильтр + сортировка
    const visibleProducts = useMemo(() => {
        let result = products;

        // 1) Поиск по названию (без учёта регистра)
        const q = search.trim().toLowerCase();
        if (q) {
            result = result.filter((p) => p.title.toLowerCase().includes(q));
        }

        // 2) Сортировка
        if (sortBy && sortDir) {
            result = [...result].sort((a, b) => {
                const av = a[sortBy as keyof Product];
                const bv = b[sortBy as keyof Product];
                if (typeof av === "number" && typeof bv === "number") {
                    return sortDir === "asc" ? av - bv : bv - av;
                }
                const as = String(av).toLowerCase();
                const bs = String(bv).toLowerCase();
                if (as < bs) return sortDir === "asc" ? -1 : 1;
                if (as > bs) return sortDir === "asc" ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [products, search, sortBy, sortDir]);

    // Клик по заголовку: asc → desc → сброс
    const handleSort = (columnId: string) => {
        if (sortBy !== columnId) {
            setSortBy(columnId);
            setSortDir("asc");
            return;
        }
        if (sortDir === "asc") {
            setSortDir("desc");
            return;
        }
        if (sortDir === "desc") {
            setSortBy(null);
            setSortDir(null);
            return;
        }
        setSortDir("asc");
    };

    const handleCreate = async (formData: Omit<Product, "id">) => {
        try {
            const created = await productsApi.create(formData);
            setProducts((prev) => [created, ...prev]);
            setShowForm(false);
        } catch {
            alert("Ошибка создания");
        }
    };

    const handleUpdate = async (formData: Omit<Product, "id">) => {
        if (!editing) return;
        const id = editing.id;
        setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...formData } : p)));
        setEditing(null);
        setShowForm(false);
        try {
            await productsApi.update(id, formData);
        } catch {
            alert("Ошибка обновления");
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Удалить товар?")) return;
        setProducts((prev) => prev.filter((p) => p.id !== id));
        try {
            await productsApi.remove(id);
        } catch {
            alert("Ошибка удаления");
        }
    };

    const columns: Column<Product>[] = [
        { id: "id", key: "id", label: "ID", sortable: true },
        { id: "title", key: "title", label: "Название", sortable: true },
        {
            id: "price",
            key: "price",
            label: "Цена",
            sortable: true,
            render: (row) => <span className="font-bold">{row.price.toLocaleString("ru-RU")} ₽</span>,
        },
        {
            id: "inStock",
            key: "inStock",
            label: "Наличие",
            sortable: true,
            render: (row) => (row.inStock ? "✅ В наличии" : "❌ Нет"),
        },
        {
            id: "actions",
            key: "id",
            label: "Действия",
            render: (row) => (
                <div className="flex gap-2">
                    <button
                        onClick={() => {
                            setEditing(row);
                            setShowForm(true);
                        }}
                        className="text-blue-600 hover:underline text-sm"
                    >
                        Изменить
                    </button>
                    <button onClick={() => handleDelete(row.id)} className="text-red-600 hover:underline text-sm">
                        Удалить
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-slate-800">📦 Товары</h1>
                    <p className="text-slate-500 mt-1">
                        {loading ? "Загрузка..." : `Всего: ${products.length}${search ? ` (найдено: ${visibleProducts.length})` : ""}`}
                    </p>
                </div>
                <button
                    onClick={() => {
                        setEditing(null);
                        setShowForm(true);
                    }}
                    className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 transition-colors"
                >
                    + Добавить
                </button>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
                    ❌ Ошибка: {error}
                </div>
            )}

            {/* Поиск */}
            <div className="flex items-center gap-3">
                <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="🔍 Поиск по названию..."
                    className="flex-1 border border-slate-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {search && (
                    <button
                        onClick={() => setSearch("")}
                        className="text-slate-500 hover:text-slate-700 text-sm px-3 py-2"
                    >
                        ✕ Сбросить
                    </button>
                )}
            </div>

            {showForm && (
                <ProductForm
                    initial={editing ?? {}}
                    onSubmit={editing ? handleUpdate : handleCreate}
                    onCancel={() => {
                        setShowForm(false);
                        setEditing(null);
                    }}
                />
            )}

            {loading && !products.length && (
                <div className="bg-white rounded-lg shadow p-8 text-center text-slate-500">
                    ⏳ Загрузка данных...
                </div>
            )}

            {products.length > 0 && (
                <DataTable
                    columns={columns}
                    data={visibleProducts}
                    sortBy={sortBy}
                    sortDir={sortDir}
                    onSort={handleSort}
                />
            )}
        </div>
    );
}