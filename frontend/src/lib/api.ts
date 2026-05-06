const BACKEND_URL = `http://${window.location.hostname}:4000`;
export const API_BASE_URL = `${BACKEND_URL}/api`;

export function getImageUrl(url: string | null | undefined): string {
  if (!url) return "/placeholder.svg";
  if (url.startsWith("/uploads")) return `${BACKEND_URL}${url}`;
  return url;
}


/**
 * Basic fetch wrapper that adds Authorization header and handles JSON
 */
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = localStorage.getItem("auth_token");
  const headers = new Headers(options.headers || {});

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(data?.error || response.statusText || "Request failed");
    }

    return data;
  } catch (error: any) {
    if (error.message === "Failed to fetch") {
      throw new Error("Connection failed. Please ensure the server is active.");
    }
    // Clean up error message to hide technical details
    const cleanMessage = error.message.replace(/http:\/\/localhost:\d+/g, 'Server');
    throw new Error(cleanMessage);
  }
}
