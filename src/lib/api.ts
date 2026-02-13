const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

interface FetchOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export async function api<T = unknown>(
  path: string,
  { method = "GET", body, token }: FetchOptions = {}
): Promise<T> {
  const headers: Record<string, string> = {};

  if (body) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || "Request failed");
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

// ── Auth ──
export async function login(email: string, password: string) {
  const form = new URLSearchParams({ username: email, password });
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: "Login failed" }));
    throw new Error(err.detail);
  }
  return res.json() as Promise<{ access_token: string; token_type: string }>;
}

export async function register(data: {
  company_name: string;
  full_name: string;
  email: string;
  password: string;
}) {
  return api("/api/auth/register", { method: "POST", body: data });
}

export async function getMe(token: string) {
  return api<{
    id: string;
    company_id: string;
    email: string;
    full_name: string;
    role: string;
  }>("/api/auth/me", { token });
}

// ── Products ──
export interface Product {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  unit: string;
  is_active: boolean;
  created_at: string;
  updated_at: string | null;
}

export async function getProducts(token: string, search = "") {
  const q = search ? `?search=${encodeURIComponent(search)}` : "";
  return api<Product[]>(`/api/products/${q}`, { token });
}

export async function createProduct(
  token: string,
  data: { name: string; price: number; stock: number; unit: string; description?: string }
) {
  return api<Product>("/api/products/", { method: "POST", body: data, token });
}

export async function updateProduct(
  token: string,
  id: string,
  data: Partial<{ name: string; price: number; stock: number; unit: string; description: string; is_active: boolean }>
) {
  return api<Product>(`/api/products/${id}`, { method: "PUT", body: data, token });
}

export async function deleteProduct(token: string, id: string) {
  return api(`/api/products/${id}`, { method: "DELETE", token });
}

// ── Invoices ──
export interface InvoiceItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface Invoice {
  id: string;
  company_id: string;
  invoice_number: string;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;
  subtotal: number;
  tax_percent: number;
  tax_amount: number;
  discount: number;
  total: number;
  status: string;
  notes: string | null;
  created_at: string;
  items: InvoiceItem[];
}

export async function getInvoices(token: string) {
  return api<Invoice[]>("/api/invoices/", { token });
}

export async function createInvoice(
  token: string,
  data: {
    customer_name: string;
    customer_email?: string;
    customer_phone?: string;
    tax_percent: number;
    discount: number;
    notes?: string;
    items: { product_id: string; quantity: number }[];
  }
) {
  return api<Invoice>("/api/invoices/", { method: "POST", body: data, token });
}

// ── Dashboard ──
export interface DashboardSummary {
  today_revenue: number;
  monthly_revenue: number;
  total_invoices_today: number;
  total_invoices_month: number;
  low_stock_items: { id: string; name: string; stock: number; unit: string }[];
}

export async function getDashboard(token: string) {
  return api<DashboardSummary>("/api/dashboard/summary", { token });
}
