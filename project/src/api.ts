export type ApiUser = {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
};

export type ApiCategory = {
  slug: string;
  name: string;
  description: string;
  image: string;
  active: boolean;
  product_count?: number;
};

export type ApiProduct = {
  ingredients: string | null;
  tools: string | null;
  steps: string | null;
  rating: number | string | null;
  reviewCount: number;
  id: number;
  slug: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  category_slug: string;
  stock: number;
  active: boolean;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export async function apiRequest<T>(
  route: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    body?: unknown;
    query?: Record<string, string>;
  } = {},
): Promise<T> {
  const { method = 'GET', body, query = {} } = options;
  const search = new URLSearchParams({ route, ...query });
  const response = await fetch(`/api/index.php?${search}`, {
    method,
    credentials: 'include',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError('Respons server tidak dapat dibaca.', response.status);
  }
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'error' in payload && typeof payload.error === 'string'
      ? payload.error
      : 'Permintaan ke server gagal.';
    throw new ApiError(message, response.status);
  }
  return payload as T;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  return 'Server tidak dapat dijangkau. Pastikan Apache dan MySQL di XAMPP sudah berjalan.';
}
