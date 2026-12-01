const BASE =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export function token() {
  return localStorage.getItem("nexora_access");
}

export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  const isFormData = options.body instanceof FormData;

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (token()) {
    headers.Authorization = `Bearer ${token()}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      data.detail || data.error || JSON.stringify(data)
    );
  }

  return data;
}