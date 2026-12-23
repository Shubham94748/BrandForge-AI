// Model options shown in the UI. The backend must validate the same limits.
export const MODELS = {
  image: [{
    id: "flux-2-klein-9b", label: "FLUX 2 Klein 9B · Cloudflare", negative: true, ratios: ["1:1", "4:3", "3:4", "16:9", "9:16"], resolutions: ["768", "1024"], qualities: ["standard"], maxOutputs: 1,
  }, {
    id: "sdxl", label: "Stable Diffusion XL (RunPod)", negative: true,
    ratios: ["1:1", "4:3", "3:4", "16:9", "9:16"],
    resolutions: ["768", "1024"], qualities: ["standard", "high"], maxOutputs: 4,
  }],
  video: [{
    id: "ltx-2.5", label: "LTX 2.5 · Magic Hour", negative: true, ratios: ["16:9", "9:16", "1:1"], resolutions: ["480p", "720p"], durations: [3, 5],
  }, {
    id: "wan-2.2", label: "Wan 2.2 · Magic Hour", negative: true, ratios: ["16:9", "9:16", "1:1"], resolutions: ["480p", "720p"], durations: [3, 5],
  }, {
    id: "wan-2.1", label: "Wan 2.1 (RunPod)", negative: true,
    ratios: ["16:9", "9:16"], resolutions: ["480p", "720p"], durations: [3, 5],
  }],
};

const BASE = "/api/generations";

export const studioApi = (client) => ({
  list: () => client.get(`${BASE}/`).then((r) => r.data.items ?? r.data),
  get: (id) => client.get(`${BASE}/${id}`).then((r) => r.data),
  status: (id) => client.get(`${BASE}/${id}/status`).then((r) => r.data),
  retry: (id) => client.post(`${BASE}/${id}/retry`).then((r) => r.data),
  remove: (id) => client.delete(`${BASE}/${id}`),
  create(type, body, file) {
    if (!file) return client.post(`${BASE}/${type}`, body).then((r) => r.data);
    const form = new FormData();
    Object.entries(body).forEach(([k, v]) => v != null && form.append(k, v));
    form.append("image", file);
    const path = type === "image" ? "image-to-image" : "image-to-video";
    return client.post(`${BASE}/${path}`, form, { headers: { "Content-Type": "multipart/form-data" } }).then((r) => r.data);
  },
});

export const isActive = (g) => ["PENDING", "SUBMITTED", "PROCESSING"].includes(g.status);

export function errorText(e) {
  const detail = e.response?.data?.detail;
  if (e.response?.status === 404 && detail === "Not Found")
    return "This backend is missing the requested route. Start this workspace's FastAPI server and check VITE_API_URL.";
  if (e.response?.status === 401) return "Your session expired. Sign in again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) return detail.map((d) => d.msg).join(". ");
  return e.response ? "The request failed. Try again." : "Can’t reach the server. Check your connection.";
}