import PrivateMedia, { downloadMedia } from "../components/PrivateMedia";
import { useEffect, useMemo, useState } from "react";
import { Download, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import { MODELS, studioApi, errorText, isActive } from "./studioApi";
import { useGenerations } from "./useGenerations";

const field = "w-full rounded-lg border border-slate-200 bg-white p-2.5 text-sm focus-visible:outline-2 focus-visible:outline-violet-600";
const ghost = "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm hover:bg-violet-50 disabled:opacity-50";
const outputs = (g) => g?.output_urls ?? (g?.output_url ? [g.output_url] : []);

function Select({ label, value, onChange, options }) {
  return (
    <label className="block text-sm text-slate-600">{label}
      <select className={`${field} mt-1`} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
      </select>
    </label>
  );
}

/** client: your existing authenticated Axios instance. brands: [{ id, name }] */
export default function AIStudio({ client, brands = [] }) {
  const api = useMemo(() => studioApi(client), [client]);
  const { items, loading, error, setError, upsert, remove } = useGenerations(api);
  const [type, setType] = useState("image");
  const [form, setForm] = useState({ prompt: "", negative: "", brand: "", seed: "" });
  const [opts, setOpts] = useState({});
  const [file, setFile] = useState(null);
  const [logos, setLogos] = useState([]);
  const [logoUrl, setLogoUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [filter, setFilter] = useState({ type: "all", status: "all" });

  const model = MODELS[type].find((m) => m.id === opts.model) ?? MODELS[type][0];
  const pick = (key, list) => (list.includes(opts[key]) ? opts[key] : list[0]);
  const ratio = pick("ratio", model.ratios);
  const resolution = pick("resolution", model.resolutions);
  const quality = model.qualities && pick("quality", model.qualities);
  const duration = model.durations && Number(opts.duration || model.durations[0]);
  const count = Number(opts.count || 1);
  const brandId = form.brand || brands[0]?.id;
  useEffect(() => {
    if (!brandId) return;
    const controller = new AbortController();
    client.get('/api/brands/' + brandId + '/assets', { signal: controller.signal })
      .then(({ data }) => setLogos(data.filter(a => a.kind === "logo")))
      .catch(e => { if (!controller.signal.aborted) setError(errorText(e)); });
    return () => controller.abort();
  }, [brandId, client, setError]);
  const set = (key) => (value) => setOpts((o) => ({ ...o, [key]: value }));
  const edit = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const selected = items.find((g) => g.id === selectedId) ?? items.find(g =>
    g.type === type && g.model_name === model.id && String(g.brand_id) === String(brandId));
  const resetPreview = () => { setSelectedId(null); setError(""); };
  const brandName = (id) => brands.find((b) => String(b.id) === String(id))?.name ?? "Unknown brand";

  async function run(action) {
    setBusy(true); setError("");
    try { await action(); } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }

  const generating = items.some(g => isActive(g) && g.model_name === model.id &&
    String(g.brand_id) === String(brandId) && g.prompt === form.prompt.trim());

  const generate = () => run(async () => {
    if (file && file.size > 10 * 1024 * 1024) return setError("Choose an image under 10 MB.");
    const body = {
      brand_id: brandId, model_name: model.id, prompt: form.prompt.trim(),
      negative_prompt: model.negative && form.negative ? form.negative : null,
      seed: ["ltx-2.5", "wan-2.2"].includes(model.id) || form.seed === "" ? null : Number(form.seed),
      aspect_ratio: ratio, resolution,
      ...(type === "image" ? { quality, num_outputs: count } : { duration }),
    };
    let source = file;
    if (logoUrl) {
      const logo = logos.find(a => a.url === logoUrl);
      if (!logo) return setError("Select the brand logo again.");
      const { data } = await client.get(logo.url, { responseType: "blob" });
      source = new File([data], logo.filename, { type: data.type });
    }
    setSelectedId(null);
    const created = await api.create(type, body, source);
    upsert(created); setSelectedId(created.id);
  });

  const shown = items.filter((g) =>
    (filter.type === "all" || g.type === filter.type) && (filter.status === "all" || g.status === filter.status));

  return (
    <div className="mx-auto max-w-7xl p-4 text-slate-900 sm:p-6">
      <h1 className="mb-5 text-2xl font-semibold">AI Studio</h1>
      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="space-y-4">
          <div className="grid grid-cols-2 rounded-lg bg-violet-50 p-1">
            {["image", "video"].map((t) => (
              <button key={t} aria-pressed={type === t} onClick={() => { resetPreview(); setType(t); setLogoUrl(""); setFile(null); setOpts({}); }}
                className={`rounded-md py-2 text-sm capitalize ${type === t ? "bg-white font-medium text-violet-700 shadow-sm" : "text-slate-600"}`}>{t}</button>
            ))}
          </div>
          <Select label="Brand" value={brandId ?? ""} onChange={(v) => { resetPreview(); setLogos([]); setLogoUrl(""); setForm(f => ({ ...f, brand: v })); }}
            options={brands.map((b) => ({ value: b.id, label: b.name }))} />
          <textarea className={field} rows={4} aria-label="Prompt" placeholder={`Describe the ${type} you want`} value={form.prompt} onChange={edit("prompt")} />
          {model.negative && <textarea className={field} rows={2} aria-label="Negative prompt" placeholder="What to leave out (optional)" value={form.negative} onChange={edit("negative")} />}
          <label className="block text-sm text-slate-600">Source image (optional)
            <input key={type} type="file" accept="image/png,image/jpeg,image/webp" className={`${field} mt-1`} onChange={(e) => { setLogoUrl(""); setFile(e.target.files[0] ?? null); }} />
          </label>
          {logos.length > 0 && !file && <Select label="Brand Kit logo" value={logoUrl} onChange={setLogoUrl}
            options={[{ value: "", label: "No logo" }, ...logos.map(a => ({ value: a.url, label: a.filename }))]} />}
          <Select label="Model" value={model.id} onChange={(value) => { resetPreview(); setOpts({ model: value }); }} options={MODELS[type].map((m) => ({ value: m.id, label: m.label }))} />
          <div className="grid grid-cols-2 gap-3">
            {(file || logoUrl) && ["ltx-2.5", "wan-2.2"].includes(model.id) ? <p className="text-sm text-slate-600">Ratio follows source image</p> : <Select label="Aspect ratio" value={ratio} onChange={set("ratio")} options={model.ratios} />}
            <Select label="Resolution" value={resolution} onChange={set("resolution")} options={model.resolutions} />
          </div>
          <details>
            <summary className="cursor-pointer text-sm font-medium">Advanced settings</summary>
            <div className="mt-3 grid grid-cols-2 gap-3">
              {type === "image" ? <>
                <Select label="Quality" value={quality} onChange={set("quality")} options={model.qualities} />
                <Select label="Outputs" value={count} onChange={set("count")} options={Array.from({ length: model.maxOutputs }, (_, i) => i + 1)} />
              </> : <Select label="Seconds" value={duration} onChange={set("duration")} options={model.durations} />}
              {!["ltx-2.5", "wan-2.2"].includes(model.id) && <label className="block text-sm text-slate-600">Seed
                <input type="number" min="0" className={`${field} mt-1`} placeholder="Random" value={form.seed} onChange={edit("seed")} />
              </label>}
            </div>
          </details>
          <button onClick={generate} disabled={busy || generating || loading || !brandId || !form.prompt.trim()}
            className="w-full rounded-lg bg-violet-700 py-3 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-40">
            {busy ? "Sending…" : generating ? "Generating..." : `Generate ${type}`}
          </button>
          {!brands.length && <p className="text-sm text-slate-500">Create a brand first to generate assets.</p>}
        </section>

        <section className="min-w-0">
          <div aria-live="polite" className="grid min-h-96 place-items-center rounded-2xl bg-slate-50 p-4">
            {!selected ? <p className="text-slate-500">Your results will appear here.</p>
              : isActive(selected) ? <p className="flex items-center gap-2 text-violet-700"><LoaderCircle className="animate-spin motion-reduce:animate-none" size={18} />{selected.status.toLowerCase()}</p>
              : selected.status === "COMPLETED" && outputs(selected).length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {outputs(selected).map((url, i) => (
                    <figure key={url} className={outputs(selected).length === 1 ? "sm:col-span-2" : ""}>
                      <PrivateMedia url={url} video={selected.type === "video"} alt={selected.prompt} className="max-h-[60vh] w-full rounded-lg object-contain" />
                      <button className={`${ghost} mt-2`} onClick={() => downloadMedia(url, `brandforge-${selected.id}-${i + 1}.${selected.type === "video" ? "mp4" : "png"}`)}><Download size={16} />Download</button>
                    </figure>
                  ))}
                </div>
              ) : <p className="text-red-700">{selected.error_message?.startsWith("Provider authentication failed") ? selected.provider + " authentication failed for this saved " + selected.type + "." : selected.error_message || `Generation ${selected.status.toLowerCase()}.`}</p>}
          </div>
          {selected && (
            <div className="mt-3 flex flex-wrap items-start gap-2">
              <div className="min-w-0 flex-1 text-sm">
                <p>{selected.prompt}</p>
                <p className="text-slate-500">{brandName(selected.brand_id)}, {selected.model_name} · {selected.provider}{selected.credits_charged != null ? ` · ${selected.credits_charged} credits` : ""}, {new Date(selected.created_at).toLocaleString()}</p>
              </div>
              {selected.status === "FAILED" && <button disabled={busy} className={ghost} onClick={() => run(async () => { const g = await api.retry(selected.id); upsert(g); setSelectedId(g.id); })}><RefreshCw size={16} />Retry</button>}
              {!isActive(selected) && <button disabled={busy} className={ghost} onClick={() => window.confirm("Delete this generation?") && run(() => remove(selected.id))}><Trash2 size={16} />Delete</button>}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
            <h2 className="text-lg font-semibold">History</h2>
            <div className="flex gap-2">
              <Select label="Type" value={filter.type} onChange={(v) => setFilter((f) => ({ ...f, type: v }))} options={["all", "image", "video"]} />
              <Select label="Status" value={filter.status} onChange={(v) => setFilter((f) => ({ ...f, status: v }))} options={["all", "PENDING", "SUBMITTED", "PROCESSING", "COMPLETED", "FAILED", "CANCELLED", "UNKNOWN"]} />
            </div>
          </div>
          {loading ? <p className="mt-3 text-sm text-slate-500">Loading history…</p>
            : !shown.length ? <p className="mt-3 text-sm text-slate-500">No generations match.</p>
            : <ul className="mt-3 divide-y divide-slate-100">
              {shown.map((g) => (
                <li key={g.id}>
                  <button onClick={() => setSelectedId(g.id)} className={`flex w-full gap-3 p-3 text-left text-sm hover:bg-violet-50 ${selected?.id === g.id ? "bg-violet-50" : ""}`}>
                    <span className="min-w-0 flex-1 truncate">{g.prompt}</span>
                    <span className="hidden text-slate-500 sm:block">{brandName(g.brand_id)}, {new Date(g.created_at).toLocaleDateString()}</span>
                    <span className="capitalize text-violet-700">{g.status.toLowerCase()}</span>
                  </button>
                </li>
              ))}
            </ul>}
        </section>
      </div>
    </div>
  );
}