import axios from "axios";
import * as outbox from "./outbox";

export const BASE = "";
export const API = `${BASE}/api`;
export const api = axios.create({ baseURL: API });

const memStore = {};
export const safeStorage = {
  getItem(k) {
    try {
      return localStorage.getItem(k) ?? memStore[k] ?? null;
    } catch {
      return memStore[k] ?? null;
    }
  },
  setItem(k, v) {
    memStore[k] = String(v);
    try {
      localStorage.setItem(k, String(v));
    } catch {
      // ignore iframe third-party storage restrictions
    }
  },
  removeItem(k) {
    delete memStore[k];
    try {
      localStorage.removeItem(k);
    } catch {
      // ignore
    }
  },
};

api.interceptors.request.use((cfg) => {
  const t = safeStorage.getItem("erp_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  const method = (cfg.method || "get").toUpperCase();
  const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
  const alreadyIdempotent = cfg.headers && (cfg.headers["Idempotency-Key"] || cfg.headers["idempotency-key"]);
  if (isMutation && !alreadyIdempotent && outbox.isForcedOffline() && cfg.url && !cfg.url.includes("/auth/login")) {
    // Reject with a synthetic offline flag so the response interceptor queues it into IndexedDB Outbox
    const err = new Error("Simulated Corridor Offline Mode");
    err.config = cfg;
    err._forcedOffline = true;
    return Promise.reject(err);
  }
  return cfg;
});
api.interceptors.response.use(
  (r) => r,
  async (e) => {
    const cfg = e?.config || {};
    const method = (cfg.method || "get").toUpperCase();
    const isMutation = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
    const isMultipart = cfg.headers && (cfg.headers["Content-Type"] || "").startsWith("multipart");
    const alreadyIdempotent = cfg.headers && (cfg.headers["Idempotency-Key"] || cfg.headers["idempotency-key"]);
    const networkError = !e.response || e._forcedOffline; // no response => offline / server unreachable

    // Auto-queue mutations when the device is offline or server is unreachable.
    if (
      isMutation &&
      !isMultipart &&
      !alreadyIdempotent &&
      (networkError || !outbox.isEffectivelyOnline()) &&
      cfg.url &&
      !cfg.url.includes("/auth/login") &&
      !cfg.url.includes("/sync/")
    ) {
      try {
        await outbox.enqueue({
          method,
          url: cfg.url,
          data: cfg.data ? (typeof cfg.data === "string" ? JSON.parse(cfg.data) : cfg.data) : undefined,
          label: `${method} ${cfg.url}`,
          module: cfg.meta?.module || "",
        });
        return { data: { _queued: true, _offline: true, number: "QUEUED-OFFLINE" }, status: 202, statusText: "Queued" };
      } catch (err) {
        return Promise.reject(e);
      }
    }

    // Auto-retry transient GET network errors (e.g. during server reload/warm-up)
    if (method === "GET" && !e.response && !e._forcedOffline && (cfg._retryCount || 0) < 2) {
      cfg._retryCount = (cfg._retryCount || 0) + 1;
      await new Promise((r) => setTimeout(r, 400 * cfg._retryCount));
      return api.request(cfg);
    }

    if (e?.response?.status === 401 && !cfg.url?.includes("/auth/login") && !window.location.pathname.startsWith("/v/")) {
      safeStorage.removeItem("erp_token");
    }
    return Promise.reject(e);
  }
);

// Register this axios instance with the outbox so replay uses the same auth.
outbox.setClient(api, {
  onAuthFailure: () => {
    safeStorage.removeItem("erp_token");
  },
});

export const errMsg = (e) => {
  const d = e?.response?.data?.detail;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) return d.map((x) => x.msg).join(", ");
  return e?.message || "Something went wrong";
};

export const reg = (cid, r) => ({
  list: (params) => api.get(`/c/${cid}/r/${r}`, { params }).then((x) => x.data),
  get: (id) => api.get(`/c/${cid}/r/${r}/${id}`).then((x) => x.data),
  create: (d) => api.post(`/c/${cid}/r/${r}`, d).then((x) => x.data),
  update: (id, d) => api.put(`/c/${cid}/r/${r}/${id}`, d).then((x) => x.data),
  remove: (id) => api.delete(`/c/${cid}/r/${r}/${id}`).then((x) => x.data),
  submit: (id) => api.post(`/c/${cid}/r/${r}/${id}/submit`).then((x) => x.data),
});

export async function openBlob(url, filename, download = false) {
  const r = await api.get(url, { responseType: "blob" });
  const u = URL.createObjectURL(r.data);
  if (download) {
    const a = document.createElement("a");
    a.href = u; a.download = filename || "file"; a.click();
  } else window.open(u, "_blank");
  setTimeout(() => URL.revokeObjectURL(u), 60000);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function uploadFile(cid, file, tag = "", stamp = "") {
  if (!outbox.isEffectivelyOnline()) {
    const data_url = await fileToDataUrl(file);
    return {
      id: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: file.name || "field_photo.jpg",
      tag,
      stamp,
      data_url,
      _offline: true,
    };
  }
  const fd = new FormData();
  fd.append("file", file); fd.append("tag", tag); fd.append("stamp", stamp);
  return (await api.post(`/c/${cid}/files`, fd)).data;
}
