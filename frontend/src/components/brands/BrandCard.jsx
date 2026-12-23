import { Link } from "react-router-dom";

import {
  ArrowUpRight,
  Pencil,
  Trash2,
} from "lucide-react";

export default function BrandCard({
  brand,
  onEdit,
  onDelete,
  view = "grid",
}) {
  const colors = Array.isArray(brand.colors) ? brand.colors : [];

  const palette = colors.length
    ? colors
    : ["#E9E5EF", "#D7D0E3", "#B9A9D7"];

  if (view === "list") {
    return (
      <article className="group flex flex-col gap-5 rounded-2xl border border-[#EAE5DE] bg-white p-5 transition-all duration-300 hover:border-[#C9BCE0] hover:shadow-[0_8px_25px_rgba(48,44,54,0.045)] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <BrandMark brand={brand} colors={palette} />

          <div className="min-w-0">
            <h3 className="truncate font-serif text-xl text-[#302C36]">
              <Link to={`/brands/${brand.id}`} className="hover:text-[#7059AC]">{brand.name}</Link>
            </h3>
            <p className="mt-1 truncate text-xs text-[#96909A]">
              {brand.industry || "Industry not specified"}
              <span className="mx-2 text-[#D4CED7]">/</span>
              {brand.style || "Style not specified"}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 sm:justify-end">
          <ColorPalette colors={palette} />

          <div className="flex items-center gap-1 border-l border-[#F0ECE7] pl-3">
            <ActionButton
              icon={Pencil}
              label="Edit brand"
              onClick={onEdit}
            />
            <ActionButton
              icon={Trash2}
              label="Delete brand"
              onClick={onDelete}
              danger
            />
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group overflow-hidden rounded-2xl border border-[#EAE5DE] bg-white transition-all duration-300 hover:-translate-y-1 hover:border-[#C9BCE0] hover:shadow-[0_15px_35px_rgba(48,44,54,0.07)]">
      {/* Visual identity preview */}
      <div className="relative flex h-40 items-center justify-center overflow-hidden bg-[#F3F0F6]">
        <div className="absolute -right-10 -top-20 h-52 w-52 rounded-full border border-[#806AAE]/15" />
        <div className="absolute -right-2 -top-12 h-36 w-36 rounded-full border border-[#806AAE]/15" />
        <div className="absolute -bottom-20 -left-10 h-48 w-48 rounded-full border border-[#806AAE]/10" />

        <div
          className="absolute inset-x-0 bottom-0 h-1"
          style={{
            background: `linear-gradient(to right, ${palette.join(", ")})`,
          }}
        />

        <div className="relative text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/80 bg-white shadow-[0_6px_20px_rgba(48,44,54,0.07)]">
            <span className="font-serif text-2xl text-[#7059AC]">
              {brand.name?.trim()?.charAt(0)?.toUpperCase() || "B"}
            </span>
          </div>

          <p className="mt-3 max-w-[190px] truncate text-[10px] font-semibold uppercase tracking-[0.2em] text-[#796A91]">
            {brand.industry || "Brand identity"}
          </p>
        </div>

        <span className="absolute right-4 top-4 rounded-lg border border-white/80 bg-white/90 p-2 text-[#806AAE] opacity-0 shadow-sm transition group-hover:opacity-100">
          <ArrowUpRight size={15} />
        </span>
      </div>

      {/* Card content */}
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-serif text-xl text-[#302C36]">
              <Link to={`/brands/${brand.id}`} className="hover:text-[#7059AC]">{brand.name}</Link>
            </h3>

            <p className="mt-1 text-xs text-[#96909A]">
              {brand.style || "Brand project"}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ActionButton
              icon={Pencil}
              label="Edit brand"
              onClick={onEdit}
            />
            <ActionButton
              icon={Trash2}
              label="Delete brand"
              onClick={onDelete}
              danger
            />
          </div>
        </div>

        <p className="mt-4 line-clamp-2 min-h-[38px] text-xs leading-5 text-[#89838E]">
          {brand.audience || "No audience description available."}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-[#F0ECE7] pt-4">
          <div>
            <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.15em] text-[#A19AA5]">
              Brand palette
            </p>
            <ColorPalette colors={palette} />
          </div>

          <span className="text-[10px] text-[#A19AA5]">
            {colors.length} colors
          </span>
        </div>
      </div>
    </article>
  );
}

function BrandMark({ brand, colors }) {
  return (
    <div
      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#EAE5DE]"
      style={{
        background: `linear-gradient(135deg, ${colors[0]}, ${colors[1] || colors[0]})`,
      }}
    >
      <span className="font-serif text-xl text-[#403A47]">
        {brand.name?.trim()?.charAt(0)?.toUpperCase() || "B"}
      </span>
    </div>
  );
}

function ColorPalette({ colors }) {
  return (
    <div className="flex items-center gap-1.5">
      {colors.slice(0, 5).map((color, index) => (
        <span
          key={`${color}-${index}`}
          title={color}
          className="h-5 w-5 rounded-full border border-black/10"
          style={{ backgroundColor: color }}
        />
      ))}
      {colors.length > 5 && (
        <span className="ml-1 text-[10px] text-[#99929E]">
          +{colors.length - 5}
        </span>
      )}
    </div>
  );
}

function ActionButton({ icon: Icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className={`rounded-lg p-2 transition ${
        danger
          ? "text-[#A39BA5] hover:bg-[#FFF1F0] hover:text-[#B44C4C]"
          : "text-[#A39BA5] hover:bg-[#F1EDF7] hover:text-[#7059AC]"
      }`}
    >
      <Icon size={16} strokeWidth={1.8} />
    </button>
  );
}
