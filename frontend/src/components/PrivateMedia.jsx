import { useEffect, useState } from "react";
import API from "../services/api";

async function mediaBlob(url) {
  if (url.startsWith("/api/")) return (await API.get(url, { responseType: "blob" })).data;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Media unavailable");
  return response.blob();
}
export async function downloadMedia(url, name) {
  try {
    const blob = await mediaBlob(url);
    const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4" }[blob.type];
    if (extension) name = name.replace(/\.(png|jpg|jpeg|webp|mp4)$/i, "") + "." + extension;
    const href = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  } catch {
    if (!url.startsWith("/api/")) window.open(url, "_blank", "noopener");
    else window.alert("Unable to download this file.");
  }
}
export default function PrivateMedia({ url, video = false, alt = "", className = "" }) {
  const [state, setState] = useState({ url: "", src: "", error: false });
  useEffect(() => {
    if (!url.startsWith("/api/")) return;
    let active = true, objectUrl;
    mediaBlob(url).then(blob => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setState({ url, src: objectUrl, error: false });
    }).catch(() => { if (active) setState({ url, src: "", error: true }); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [url]);
  const src = url.startsWith("/api/") ? (state.url === url ? state.src : "") : url;
  if (!src) return <p className="text-sm text-gray-500">{state.url === url && state.error ? "Media unavailable." : "Loading media…"}</p>;
  return video ? <video src={src} controls className={className} /> : <img src={src} alt={alt} className={className} />;
}
