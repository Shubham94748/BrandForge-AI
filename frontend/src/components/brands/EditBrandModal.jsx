
import { useEffect, useState } from "react";
import {
  X,
  Save,
  Palette,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

const defaultColors = ["#171717", "#FFFFFF", "#C8A96A"];

const inputClass =
  "w-full rounded-xl border border-[#E8E3DC] bg-[#FDFCFA] px-4 py-3 text-sm text-[#302C36] outline-none transition focus:border-[#8B75BD] focus:ring-4 focus:ring-[#8B75BD]/10";

export default function EditBrandModal({
  brand,
  onClose,
  onSave,
  saving,
  error,
}) {
  const [form, setForm] = useState({
    name: "",
    industry: "",
    audience: "",
    style: "",
    colors: defaultColors,
  });

  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!brand) return;

    setForm({
      name: brand.name || "",
      industry: brand.industry || "",
      audience: brand.audience || "",
      style: brand.style || "",
      colors: Array.isArray(brand.colors) && brand.colors.length
        ? [...brand.colors]
        : [...defaultColors],
    });

    setValidationError("");
  }, [brand]);

  if (!brand) return null;

  const update = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setValidationError("");
  };

  const updateColor = (index, value) => {
    setForm((previous) => ({
      ...previous,
      colors: previous.colors.map((color, i) =>
        i === index ? value : color
      ),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.name.trim()) {
      setValidationError("Brand name is required.");
      return;
    }

    if (!form.industry.trim() || !form.style.trim()) {
      setValidationError("Industry and brand style are required.");
      return;
    }

    onSave({
      ...form,
      name: form.name.trim(),
      industry: form.industry.trim(),
      audience: form.audience.trim(),
      style: form.style.trim(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#211D28]/45 p-4 backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-brand-title"
        className="max-h-[92vh] w-full max-w-[580px] overflow-y-auto rounded-2xl border border-white/70 bg-[#FCFBF9] shadow-[0_25px_80px_rgba(20,15,30,0.22)]"
      >
        <header className="flex items-center justify-between border-b border-[#EAE5DE] px-6 py-6 sm:px-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#806AAE]">
              Brand management
            </p>
            <h2
              id="edit-brand-title"
              className="mt-2 font-serif text-2xl text-[#302C36]"
            >
              Edit brand
            </h2>
            <p className="mt-1 text-xs text-[#96909A]">
              Update your brand identity details.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close edit dialog"
            className="rounded-lg p-2 text-[#8E8791] transition hover:bg-[#F1EDF7] hover:text-[#7059AC] disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 px-6 py-7 sm:px-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Brand name">
              <input
                required
                maxLength={80}
                value={form.name}
                onChange={(event) => update("name", event.target.value)}
                className={inputClass}
                placeholder="Brand name"
              />
            </Field>

            <Field label="Industry">
              <input
                required
                value={form.industry}
                onChange={(event) => update("industry", event.target.value)}
                className={inputClass}
                placeholder="Industry"
              />
            </Field>
          </div>

          <Field label="Target audience">
            <textarea
              value={form.audience}
              maxLength={1000}
              onChange={(event) => update("audience", event.target.value)}
              className={`${inputClass} min-h-[100px] resize-y`}
              placeholder="Describe your customers..."
            />
          </Field>

          <Field label="Brand style">
            <input
              required
              value={form.style}
              onChange={(event) => update("style", event.target.value)}
              className={inputClass}
              placeholder="e.g. Minimal Luxury"
            />
          </Field>

          <div>
            <div className="mb-4 flex items-center gap-2">
              <Palette size={16} className="text-[#806AAE]" />
              <p className="text-xs font-semibold text-[#504A57]">
                Brand color palette
              </p>
            </div>

            <div className="space-y-3">
              {form.colors.map((color, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded-xl border border-[#EAE5DE] bg-white p-3"
                >
                  <div>
                    <p className="text-xs font-medium text-[#504A57]">
                      {["Primary", "Secondary", "Accent"][index] || `Color ${index + 1}`}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-[#96909A]">
                      {color}
                    </p>
                  </div>

                  <input
                    type="color"
                    value={color}
                    onChange={(event) => updateColor(index, event.target.value)}
                    aria-label={`Brand color ${index + 1}`}
                    className="h-10 w-10 cursor-pointer rounded-lg border border-[#EAE5DE] bg-white p-1"
                  />
                </div>
              ))}
            </div>

            <div className="mt-4 flex h-12 overflow-hidden rounded-lg border border-black/5">
              {form.colors.map((color, index) => (
                <div
                  key={index}
                  className="flex-1"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          {(validationError || error) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-xs leading-5 text-red-700"
            >
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {validationError || error}
            </div>
          )}

          <footer className="flex justify-end gap-3 border-t border-[#EAE5DE] pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-[#E5E0E8] bg-white px-5 py-3 text-xs font-medium text-[#6F6873] transition hover:bg-[#F7F4F8] disabled:opacity-40"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#7059AC] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#5F499A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <LoaderCircle size={15} className="animate-spin" />
              ) : (
                <Save size={15} />
              )}
              {saving ? "Saving..." : "Save changes"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-[#504A57]">
        {label}
      </label>
      {children}
    </div>
  );
}
