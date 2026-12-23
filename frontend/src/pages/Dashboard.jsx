
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Plus,
  Layers3,
  Sparkles,
  Image,
  ArrowRight,
  Palette
} from "lucide-react";

import PrivateMedia from "../components/PrivateMedia";
import API from "../services/api";
import PageHeader from "../components/layout/PageHeader";

const quickActions = [
  {
    title: "Create a brand",
    description: "Build a new brand identity.",
    icon: Plus,
    path: "/create"
  },
  {
    title: "Explore AI Studio",
    description: "Generate creative visuals.",
    icon: Sparkles,
    path: "/ai-studio"
  },
  {
    title: "Manage brand kit",
    description: "Organize your visual assets.",
    icon: Palette,
    path: "/brand-kit"
  }
];

export default function Dashboard() {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [generationLoading, setGenerationLoading] = useState(true);

  useEffect(() => {
    let active = true;

    API.get("/api/brands/")
      .then((response) => {
        if (active) {
          setBrands(Array.isArray(response.data) ? response.data : []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.detail ||
            "Unable to load your brands."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    API.get("/api/dashboard")
      .then(({ data }) => {
        if (active) setSummary(data);
      })
      .catch(() => { if (active) setSummary(null); })
      .finally(() => { if (active) setGenerationLoading(false); });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="space-y-9">

      <PageHeader
        eyebrow="YOUR CREATIVE SPACE"
        title="A place for bold ideas."
        description="Shape your next brand identity, all in one workspace."
        action={
          <Link
            to="/create"
            className="inline-flex items-center justify-center gap-2 bg-[#7059AC] hover:bg-[#5F499A] text-white text-sm font-medium px-5 py-3 rounded-lg shadow-sm transition"
          >
            <Plus size={17} />
            Create new brand
          </Link>
        }
      />

      {/* Welcome banner */}
      <section className="relative overflow-hidden bg-[#292631] rounded-xl p-7 md:p-10 text-white">
        <div className="relative z-10 max-w-xl">
          <p className="text-[10px] tracking-[3px] uppercase text-[#B9A9E2] font-semibold">
            THE BRAND CREATION STUDIO
          </p>

          <h2 className="font-serif text-3xl md:text-[42px] leading-tight mt-4">
            Turn your vision into
            <span className="block text-[#C6B6F0] italic">
              a lasting identity.
            </span>
          </h2>

          <p className="text-sm text-[#C1BDC9] leading-7 mt-4 max-w-md">
            From the first idea to a complete visual identity,
            bring every part of your brand together.
          </p>

          <Link
            to="/create"
            className="inline-flex items-center gap-3 mt-7 text-sm font-semibold bg-white text-[#302A3B] px-5 py-3 rounded-lg hover:bg-[#F1ECFA] transition"
          >
            Start creating
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="absolute -right-20 -bottom-44 w-[440px] h-[440px] rounded-full border border-white/10" />
        <div className="absolute -right-5 -bottom-32 w-[340px] h-[340px] rounded-full border border-white/10" />
        <div className="absolute right-12 -bottom-20 w-[220px] h-[220px] rounded-full bg-[#8D77C6]/20 blur-3xl" />
      </section>

      {/* Statistics */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-2xl text-[#302C36]">
            Your workspace
          </h2>
          <span className="text-xs text-[#99929E]">
            Live account data
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            icon={Layers3}
            label="Total brands"
            value={loading ? "..." : brands.length}
            description="Saved in your account"
          />

          <StatCard
            icon={Image}
            label="AI images"
            value={generationLoading ? "..." : summary?.images ?? "—"}
            description="Image generation records"
          />
          <StatCard icon={Sparkles} label="AI videos" value={generationLoading ? "..." : summary?.videos ?? "—"} description="Video generation records" />
        </div>
        <h3 className="font-serif text-xl mt-5 mb-3">Recent generation activity</h3>
        {summary?.recent?.length ? <ul className="rounded-xl border bg-white divide-y">{summary.recent.map(g=><li key={g.id} className="p-3 text-sm flex gap-3 items-center">{g.status === "COMPLETED" && g.output_urls?.[0] && <PrivateMedia url={g.output_urls[0]} video={g.type === "video"} alt={g.prompt} className="w-24 h-16 object-contain rounded" />}<span><Link to="/ai-studio" className="text-[#7059AC]">{g.prompt}</Link> · {g.type} · {g.status}</span></li>)}</ul> : <p className="text-sm text-gray-500">{generationLoading ? "Loading…" : summary ? "No generation activity yet." : "Unable to load generation activity."}</p>}
      </section>

      {/* Recent projects */}
      <section>
        <div className="flex justify-between items-center mb-5">
          <div>
            <p className="text-[10px] tracking-[2px] uppercase text-[#907ABF] font-semibold">
              YOUR COLLECTION
            </p>
            <h2 className="font-serif text-2xl text-[#302C36] mt-1">
              Recent projects
            </h2>
          </div>

          <Link
            to="/brands"
            className="text-sm text-[#7059AC] font-semibold flex items-center gap-2 hover:gap-3 transition-all"
          >
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-100 text-red-700 p-4 rounded-lg text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-[#EAE6E0] rounded-xl p-10 text-center text-sm text-[#89838E]">
            Loading your projects...
          </div>
        ) : !error && brands.length === 0 ? (
          <div className="bg-white border border-[#EAE6E0] rounded-xl p-10 md:p-14 text-center">
            <div className="w-14 h-14 rounded-full bg-[#F0ECF8] text-[#7962B4] flex items-center justify-center mx-auto">
              <Sparkles size={24} />
            </div>

            <h3 className="font-serif text-2xl mt-5 text-[#302C36]">
              Your story starts here.
            </h3>

            <p className="text-sm text-[#918B96] mt-2">
              Create your first brand identity and build something memorable.
            </p>

            <Link
              to="/create"
              className="inline-flex items-center gap-2 mt-6 bg-[#7059AC] text-white px-5 py-3 rounded-lg text-sm hover:bg-[#5F499A]"
            >
              <Plus size={16} />
              Create your first brand
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {brands.slice(0, 6).map((brand) => (
              <article
                key={brand.id}
                className="bg-white border border-[#EAE6E0] rounded-xl p-5 hover:border-[#B8A9D9] hover:shadow-lg hover:shadow-[#3A2C50]/5 transition-all duration-300"
              >
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 rounded-lg bg-[#F0ECF8] flex items-center justify-center text-[#7962B4]">
                    <Palette size={20} />
                  </div>
                  <ArrowUpRight size={17} className="text-[#AAA3AF]" />
                </div>

                <h3 className="font-serif text-xl text-[#302C36] mt-5">
                  {brand.name}
                </h3>

                <p className="text-xs text-[#99929E] mt-1">
                  {brand.industry || "Brand project"}
                </p>

                <div className="flex items-center justify-between mt-5 pt-4 border-t border-[#F0EDE9]">
                  <div className="flex items-center gap-1.5">
                    {(brand.colors || []).slice(0, 5).map((color, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                        title={color}
                      />
                    ))}
                  </div>

                  <span className="text-[10px] text-[#9B95A0] uppercase tracking-wider">
                    {brand.style || "Identity"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Quick actions */}
      <section>
        <h2 className="font-serif text-2xl text-[#302C36] mb-5">
          Create something new
        </h2>

        <div className="grid md:grid-cols-3 gap-4">
          {quickActions.map(({ title, description, icon: Icon, path }) => (
            <Link
              key={path}
              to={path}
              className="bg-white border border-[#EAE6E0] rounded-xl p-5 group hover:border-[#B8A9D9] hover:shadow-md transition"
            >
              <div className="w-10 h-10 bg-[#F0ECF8] text-[#7962B4] rounded-lg flex items-center justify-center">
                <Icon size={19} />
              </div>

              <h3 className="text-sm font-semibold text-[#302C36] mt-4">
                {title}
              </h3>

              <p className="text-xs text-[#99929E] mt-2">
                {description}
              </p>

              <ArrowRight
                size={17}
                className="mt-4 text-[#8069B8] group-hover:translate-x-1 transition-transform"
              />
            </Link>
          ))}
        </div>
      </section>

      <footer className="pt-5 border-t border-[#EAE6E0] flex flex-col sm:flex-row justify-between gap-2 text-[11px] text-[#A19AA5]">
        <span>BrandForge AI · Creative workspace</span>
        <span>Designed for ideas that last.</span>
      </footer>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, description }) {
  return (
    <div className="bg-white border border-[#EAE6E0] rounded-xl p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-lg bg-[#F0ECF8] flex items-center justify-center text-[#7962B4]">
        <Icon size={21} />
      </div>

      <div>
        <p className="text-xs text-[#99929E]">{label}</p>
        <p className="text-2xl font-semibold text-[#302C36] mt-0.5">
          {value}
        </p>
        <p className="text-[10px] text-[#AAA3AF] mt-1">
          {description}
        </p>
      </div>
    </div>
  );
}
