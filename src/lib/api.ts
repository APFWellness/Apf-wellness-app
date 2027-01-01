export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const response = await fetch(path, { ...init, headers, cache: "no-store" });
  const text = await response.text();
  let data = {} as T & { error?: string };
  if (text) {
    try {
      data = JSON.parse(text) as T & { error?: string };
    } catch {
      if (response.status === 401) {
        sendToLogin();
        throw new Error("Sign in required");
      }
      throw new Error("The studio could not load. Try again, or sign out and sign back in.");
    }
  }
  if (response.status === 401) {
    sendToLogin();
    throw new Error(data.error || "Sign in required");
  }
  if (!response.ok) {
    throw new Error(data.error || "Request failed");
  }
  return data;
}

function sendToLogin() {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login" || window.location.pathname === "/setup") return;
  window.location.replace("/login");
}

export function money(cents: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);
}
