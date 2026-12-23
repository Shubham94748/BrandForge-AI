
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Search,
  Plus,
  Grid2X2,
  List,
  Layers3,
  RefreshCw,
  SlidersHorizontal
} from "lucide-react";

import API from "../services/api";
import PageHeader from "../components/layout/PageHeader";
import BrandCard from "../components/brands/BrandCard";
import EditBrandModal from "../components/brands/EditBrandModal";

export default function MyBrands() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [params, setParams] = useSearchParams();
  const search = params.get("search") || "";
  const setSearch = value => setParams(value ? { search: value } : {}, { replace: true });
  const [industry, setIndustry] = useState("All industries");
  const [style, setStyle] = useState("All styles");
  const [view, setView] = useState("grid");
  const [selectedBrand, setSelectedBrand] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchBrands = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await API.get("/api/brands/");
      setBrands(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load your brands."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBrands();
  }, [fetchBrands]);

  const industries = useMemo(
    () => [...new Set(brands.map(b => b.industry).filter(Boolean))],
    [brands]
  );

  const styles = useMemo(
    () => [...new Set(brands.map(b => b.style).filter(Boolean))],
    [brands]
  );

  const filteredBrands = useMemo(() => {
    return brands.filter(brand => {
      const matchesSearch = brand.name
        ?.toLowerCase()
        .includes(search.toLowerCase());

      const matchesIndustry =
        industry === "All industries" || brand.industry === industry;

      const matchesStyle =
        style === "All styles" || brand.style === style;

      return matchesSearch && matchesIndustry && matchesStyle;
    });
  }, [brands, search, industry, style]);

  const handleUpdate = async (form) => {
    if (!selectedBrand) return;

    setSaving(true);

    try {
      const response = await API.put(
        `/api/brands/${selectedBrand.id}`,
        form
      );

      setBrands(prev =>
        prev.map(brand =>
          brand.id === selectedBrand.id
            ? { ...brand, ...response.data }
            : brand
        )
      );

      setSelectedBrand(null);
    } catch (err) {
      alert(err.response?.data?.detail || "Unable to update brand.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (brand) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${brand.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await API.delete(`/api/brands/${brand.id}`);

      setBrands(prev =>
        prev.filter(item => item.id !== brand.id)
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Unable to delete brand.");
    }
  };

  return (
    <div className="w-full min-w-0 space-y-8">

      <PageHeader
        eyebrow="BRAND MANAGEMENT"
        title="My Brands"
        description="Manage, organize and refine your brand identities."
        action={
          <Link
            to="/create"
            className="inline-flex items-center gap-2 bg-[#7059AC] hover:bg-[#5F499A] text-white px-5 py-3 rounded-lg text-sm font-medium transition"
          >
            <Plus size={17} />
            Create Brand
          </Link>
        }
      />

      {/* Overview */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="bg-white border border-[#EAE6E0] rounded-xl p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-[#F0ECF8] text-[#7962B4] rounded-lg flex items-center justify-center">
            <Layers3 size={22} />
          </div>

          <div>
            <p className="text-xs text-[#99929E]">Total brands</p>
            <p className="text-2xl font-semibold text-[#302C36]">
              {loading ? "..." : brands.length}
            </p>
          </div>
        </div>

        <div className="bg-white border border-[#EAE6E0] rounded-xl p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-[#F0ECF8] text-[#7962B4] rounded-lg flex items-center justify-center">
            <SlidersHorizontal size={22} />
          </div>

          <div>
            <p className="text-xs text-[#99929E]">Matching results</p>
            <p className="text-2xl font-semibold text-[#302C36]">
              {loading ? "..." : filteredBrands.length}
            </p>
          </div>
        </div>
      </section>

      {/* Search and filters */}
      <section className="bg-white border border-[#EAE6E0] rounded-xl p-4">
        <div className="flex flex-col xl:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-[#AAA3AF]"
            />

            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search your brands..."
              className="field pl-11"
            />
          </div>

          <select
            value={industry}
            onChange={e => setIndustry(e.target.value)}
            className="field xl:w-48"
          >
            <option>All industries</option>
            {industries.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            value={style}
            onChange={e => setStyle(e.target.value)}
            className="field xl:w-44"
          >
            <option>All styles</option>
            {styles.map(item => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <div className="flex border border-[#EAE6E0] rounded-lg p-1">
            <button
              onClick={() => setView("grid")}
              aria-label="Grid view"
              className={`p-2 rounded-md ${view === "grid" ? "bg-[#F0ECF8] text-[#7059AC]" : "text-[#99929E]"}`}
            >
              <Grid2X2 size={18} />
            </button>

            <button
              onClick={() => setView("list")}
              aria-label="List view"
              className={`p-2 rounded-md ${view === "list" ? "bg-[#F0ECF8] text-[#7059AC]" : "text-[#99929E]"}`}
            >
              <List size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Brand collection */}
      <section>
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-[10px] uppercase tracking-[2px] text-[#8975B7] font-semibold">
              YOUR COLLECTION
            </p>
            <h2 className="font-serif text-2xl text-[#302C36] mt-1">
              All brand identities
            </h2>
          </div>

          <button
            onClick={fetchBrands}
            disabled={loading}
            className="flex items-center gap-2 text-xs text-[#7962B4] hover:text-[#5F499A] disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="bg-white border border-[#EAE6E0] rounded-xl p-16 text-center text-sm text-[#99929E]">
            Loading your brand collection...
          </div>
        ) : error ? (
          <div className="bg-white border border-red-100 rounded-xl p-10 text-center">
            <p className="text-red-600 text-sm">{error}</p>
            <button
              onClick={fetchBrands}
              className="mt-4 bg-[#7059AC] text-white px-5 py-2 rounded-lg text-sm"
            >
              Try again
            </button>
          </div>
        ) : filteredBrands.length === 0 ? (
          <div className="bg-white border border-[#EAE6E0] rounded-xl p-12 text-center">
            <div className="w-14 h-14 rounded-full bg-[#F0ECF8] text-[#7962B4] flex items-center justify-center mx-auto">
              <Layers3 size={24} />
            </div>

            <h3 className="font-serif text-2xl text-[#302C36] mt-5">
              {brands.length === 0
                ? "Your collection starts here."
                : "No matching brands found."}
            </h3>

            <p className="text-sm text-[#99929E] mt-2">
              {brands.length === 0
                ? "Create your first brand identity to get started."
                : "Try changing your search or filters."}
            </p>

            {brands.length === 0 && (
              <Link
                to="/create"
                className="inline-flex items-center gap-2 mt-6 bg-[#7059AC] text-white px-5 py-3 rounded-lg text-sm"
              >
                <Plus size={16} />
                Create your first brand
              </Link>
            )}
          </div>
        ) : (
          <div className={
            view === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5"
              : "flex flex-col gap-3"
          }>
            {filteredBrands.map(brand => (
              <BrandCard
                key={brand.id}
                brand={brand}
                view={view}
                onEdit={() => setSelectedBrand(brand)}
                onDelete={() => handleDelete(brand)}
              />
            ))}
          </div>
        )}
      </section>

      <EditBrandModal
        brand={selectedBrand}
        onClose={() => setSelectedBrand(null)}
        onSave={handleUpdate}
        saving={saving}
      />

    </div>
  );
}
