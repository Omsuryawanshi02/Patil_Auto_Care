export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface UserInfo {
  id: string;
  name: string;
  username: string;
  role: "owner" | "advisor" | "head_mechanic" | "mechanic" | "customer";
  is_active: boolean;
}

export interface ExtraWorkItem {
  id: string;
  job_id: string;
  description: string;
  estimated_price: string | number;
  approval_status: "pending" | "approved" | "rejected";
  approval_method: string | null;
  recorded_by: string | null;
  recorded_by_name: string | null;
  decided_at: string | null;
  work_started: boolean;
  created_at: string;
}

export interface JobSummary {
  id: string;
  job_number: string;
  public_token: string;
  customer_name: string;
  phone: string;
  contact_preference: "whatsapp" | "calls_only";
  registration_number: string;
  model: string;
  kilometres: number;
  service_type: string;
  estimated_cost: string | number;
  final_amount: string | number | null;
  promised_at: string;
  status: "received" | "in_progress" | "ready" | "delivered";
  waiting_for_approval: boolean;
  waiting_for_part: boolean;
  waiting_part_reason: string | null;
  bay_number: number | null;
  assigned_mechanic_id: string | null;
  assigned_mechanic_name: string | null;
  is_late: boolean;
  is_disputed: boolean;
  ready_at: string | null;
  delivered_at: string | null;
  created_at: string;
}

export interface JobDetail extends JobSummary {
  complaints: string;
  dispute_note: string | null;
  whatsapp_ready_url: string | null;
  extra_work: ExtraWorkItem[];
  job_parts: Array<{
    id: string;
    part_id: string;
    part_name: string;
    quantity_used: number;
    out_of_stock_event: boolean;
    note: string | null;
    created_at: string;
  }>;
  payments: Array<{
    id: string;
    amount: string | number;
    mode: string;
    is_settlement: boolean;
    paid_at: string;
  }>;
  contact_attempts: Array<{
    id: string;
    outcome: string;
    note: string | null;
    attempted_at: string;
    attempted_by_name: string | null;
  }>;
  status_history: Array<{
    id: string;
    old_status: string | null;
    new_status: string;
    changed_by_name: string | null;
    note: string | null;
    changed_at: string;
  }>;
}

export interface PartItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  low_stock_threshold: number;
  unit_price: string | number;
  is_low_stock: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function getStoredUser(): UserInfo | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem("pac_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserInfo;
  } catch {
    return null;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("pac_token");
}

export function setAuth(token: string, user: UserInfo) {
  localStorage.setItem("pac_token", token);
  localStorage.setItem("pac_user", JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem("pac_token");
  localStorage.removeItem("pac_user");
}

export async function apiFetch<T>(path: string, options: RequestInit = {}, withAuth = true): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  if (withAuth) {
    const token = getStoredToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body.detail) {
        msg = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
      }
    } catch {
      // ignore non-json
    }
    if (res.status === 401 && typeof window !== "undefined" && withAuth) {
      clearAuth();
    }
    throw new ApiError(res.status, msg);
  }
  return res.json() as Promise<T>;
}
