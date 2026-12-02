import { api } from "./client";
import type { Product } from "../types";

// JSONPlaceholder отдаёт /posts с полями { id, userId, title, body }
interface PostDTO {
    id: number;
    userId: number;
    title: string;
    body: string;
}

const STORAGE_KEY = "admin_panel_products";

// Красивые русские названия вместо латинского текста JSONPlaceholder
const RUSSIAN_TITLES = [
    "Ноутбук Lenovo IdeaPad 3",
    "Смартфон Xiaomi Redmi Note 12",
    "Наушники Sony WH-1000XM4",
    "Монитор Dell 27\" IPS",
    "Клавиатура Logitech MX Keys",
    "Мышь Logitech MX Master 3",
    "Веб-камера Logitech C920",
    "Колонка JBL Flip 6",
];

const PRICES = [54990, 8990, 12490, 38990, 7490, 12990, 3490, 23990];

function toProduct(post: PostDTO, index: number): Product {
    return {
        id: post.id,
        title: RUSSIAN_TITLES[index % RUSSIAN_TITLES.length],
        price: PRICES[index % PRICES.length],
        inStock: post.id % 2 === 1,
    };
}

// ===== localStorage helpers =====
function loadFromStorage(): Product[] | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

function saveToStorage(products: Product[]) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

// ===== API =====
export const productsApi = {
    list: async (): Promise<Product[]> => {
        // 1) Если в localStorage уже что-то есть — отдаём его (без сети)
        const cached = loadFromStorage();
        if (cached) return cached;

        // 2) Иначе грузим стартовые 8 товаров с JSONPlaceholder
        const posts = await api.get<PostDTO[]>("/posts");
        const products = posts.slice(0, 8).map(toProduct);
        saveToStorage(products);
        return products;
    },

    create: async (data: Omit<Product, "id">): Promise<Product> => {
        const current = loadFromStorage() ?? [];
        // Новый id = максимальный + 1 (стабильно, не Date.now())
        const nextId = current.reduce((max, p) => Math.max(max, p.id), 0) + 1;
        const created: Product = { ...data, id: nextId };
        saveToStorage([created, ...current]);
        return created;
    },

    update: async (id: number, data: Partial<Product>): Promise<Product | undefined> => {
        const current = loadFromStorage() ?? [];
        let updated: Product | undefined;
        const next = current.map((p) => {
            if (p.id !== id) return p;
            updated = { ...p, ...data };
            return updated;
        });
        saveToStorage(next);
        return updated;
    },

    remove: async (id: number): Promise<void> => {
        const current = loadFromStorage() ?? [];
        saveToStorage(current.filter((p) => p.id !== id));
    },
};