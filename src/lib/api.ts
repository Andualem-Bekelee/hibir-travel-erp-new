let authToken = '';

export function setAuthToken(token: string): void {
  authToken = token;
}

export function getAuthToken(): string {
  return authToken;
}

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  return headers;
}

export async function apiGet<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function apiPost<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function apiPut<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function apiPatch<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function apiDelete(url: string): Promise<void> {
  const res = await fetch(url, {
    method: 'DELETE',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatEtb(amountEtb: number): string {
  return `ETB ${new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amountEtb))}`;
}

const CUSTOMER_TOKEN_STORAGE_KEY = 'hibir_customer_token';
const CUSTOMER_EMAIL_STORAGE_KEY = 'hibir_remembered_email';

let customerToken = '';

export function setCustomerToken(token: string): void {
  customerToken = token;
}

export function getCustomerToken(): string {
  return customerToken;
}

export function persistCustomerSession(token: string, remember: boolean, email?: string): void {
  customerToken = token;
  try {
    if (remember && token) {
      window.localStorage.setItem(CUSTOMER_TOKEN_STORAGE_KEY, token);
      if (email) {
        window.localStorage.setItem(CUSTOMER_EMAIL_STORAGE_KEY, email.trim().toLowerCase());
      }
    } else {
      window.localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(CUSTOMER_EMAIL_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function getStoredCustomerToken(): string {
  try {
    return window.localStorage.getItem(CUSTOMER_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function getRememberedCustomerEmail(): string {
  try {
    return window.localStorage.getItem(CUSTOMER_EMAIL_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearCustomerSession(): void {
  customerToken = '';
  try {
    window.localStorage.removeItem(CUSTOMER_TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function customerHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (customerToken) {
    headers.Authorization = `Bearer ${customerToken}`;
  }
  return headers;
}

export async function portalGet<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: customerHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function portalPost<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: customerHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function portalPatch<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: customerHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

let foreignBranchToken = '';

export function setForeignBranchToken(token: string): void {
  foreignBranchToken = token;
}

export function getForeignBranchToken(): string {
  return foreignBranchToken;
}

function foreignBranchHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...(extra ?? {}) };
  if (foreignBranchToken) {
    headers.Authorization = `Bearer ${foreignBranchToken}`;
  }
  return headers;
}

export async function foreignGet<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: foreignBranchHeaders() });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function foreignPost<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: foreignBranchHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function foreignPatch<T>(url: string, data: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'PATCH',
    headers: foreignBranchHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error((body as { error?: string }).error || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export function exportRowsToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>): void {
  const escapeCell = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

async function readValidatedImageDataUrl(file: File): Promise<string> {
  const allowed = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);
  if (!allowed.has(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP image.');
  }
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('Image size must be 3 MB or smaller.');
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadImageFile(file: File): Promise<string> {
  const dataUrl = await readValidatedImageDataUrl(file);
  const res = await apiPost<{ url: string }>('/api/uploads/image', { dataUrl });
  return res.url;
}

export async function uploadForeignImageDataUrl(dataUrl: string): Promise<string> {
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,/.test(dataUrl)) {
    throw new Error('Captured photo must be a PNG, JPG, or WebP image.');
  }
  const res = await foreignPost<{ url: string }>('/api/foreign-branch/uploads/image', { dataUrl });
  return res.url;
}

export async function uploadForeignImageFile(file: File): Promise<string> {
  const dataUrl = await readValidatedImageDataUrl(file);
  return uploadForeignImageDataUrl(dataUrl);
}

