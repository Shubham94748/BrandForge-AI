
import { useEffect, useState } from "react";
import {
  Sparkles,
  Image as ImageIcon,
  WandSparkles,
  ChevronDown,
  Download,
  History,
  Palette,
  Layers3,
  Maximize2,
  AlertCircle,
  LoaderCircle,
  SlidersHorizontal,
  X
} from "lucide-react";

import PrivateMedia, { downloadMedia } from "../components/PrivateMedia";
import API from "../services/api";
import { generateBrandImage } from "../services/generationService";
import { studioApi, errorText, isActive } from "../features/studioApi";
import { useGenerations } from "../features/useGenerations";

const generationApi = studioApi(API);

const styles = [
  "Luxury Editorial",
  "Minimalist",
  "Modern Commercial",
  "Cinematic",
  "Product Photography",
  "Lifestyle",
  "Abstract",
  "Photorealistic"
];

const ratios = [
  { label: "Square", value: "1:1" },
  { label: "Landscape", value: "16:9" },
  { label: "Portrait", value: "9:16" },
  { label: "Social", value: "4:5" }
];

export default function AIStudio() {
  const [brands, setBrands] = useState([]);
  const [brandId, setBrandId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [style, setStyle] = useState("Luxury Editorial");
  const [model, setModel] = useState("FLUX 2 Klein 9B");
  const flux = model === "FLUX 2 Klein 9B";
  const [ratio, setRatio] = useState("1:1");
  const [imageCount, setImageCount] = useState("1");
  const [resolution, setResolution] = useState("1024");
  const [advanced, setAdvanced] = useState(false);
  const [seed, setSeed] = useState("");
  const [guidance, setGuidance] = useState(7);
  const [steps, setSteps] = useState(30);
  const [loadingBrands, setLoadingBrands] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const { items: history, loading: loadingHistory, error: historyError, upsert } = useGenerations(generationApi);
  const imageHistory = history.filter(item => item.type === "image");
  const preview = imageHistory[0];

  useEffect(() => {
    const loadBrands = async () => {
      try {
        const response = await API.get("/api/brands/");
        const data = Array.isArray(response.data) ? response.data : [];

        setBrands(data);

        if (data.length > 0) {
          setBrandId(String(data[0].id));
        }
      } catch (err) {
        setError(
          errorText(err)
        );
      } finally {
        setLoadingBrands(false);
      }
    };

    loadBrands();
  }, []);

  const selectedBrand = brands.find(
    brand => String(brand.id) === String(brandId)
  );

  const handleGenerate = async () => {
    if (!selectedBrand) {
      setError("Please select a brand first.");
      return;
    }

    if (!prompt.trim()) {
      setError("Please enter an image generation prompt.");
      return;
    }

    setGenerating(true);
    setError("");

    try {
      const created = await generateBrandImage({
        brand_id: selectedBrand.id,
        prompt,
        negative_prompt: negativePrompt,
        model,
        style,
        aspect_ratio: ratio,
        resolution: Number(resolution),
        num_images: Number(imageCount),
        guidance_scale: guidance,
        steps,
        seed: seed ? Number(seed) : null
      });
      upsert(created);
      if (created.status === "FAILED") setError(created.error_message || "Generation failed.");
    } catch (err) {
      setError(err.response ? errorText(err) : (err.message || "Image generation is currently unavailable."));
    } finally {
      setGenerating(false);
    }
  };

  const suggestions = [
    "Luxury product photography",
    "Premium fashion campaign",
    "Minimal brand advertisement",
    "Editorial product composition"
  ];

  return (
    <div className="w-full min-w-0 space-y-7 pb-12">

      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="text-[10px] font-bold tracking-[2.5px] text-[#8975B7] uppercase">
            CREATIVE INTELLIGENCE
          </p>

          <h1 className="font-serif text-3xl md:text-4xl text-[#302C36] mt-2">
            AI Studio
          </h1>

          <p className="text-sm text-[#918B96] mt-2">
            Transform your brand identity into beautiful visual assets.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs border border-[#EAE6E0] rounded-lg px-4 py-3 bg-white">
          <span className="w-2 h-2 rounded-full bg-amber-400" />
          <span className="text-[#827B88]">
            GPU service required
          </span>
        </div>
      </header>

      {/* Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">

        {/* Main creative workspace */}
        <section className="min-w-0 bg-white border border-[#EAE6E0] rounded-xl overflow-hidden">

          <div className="px-6 py-5 border-b border-[#F0EDE9] flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl text-[#302C36]">
                Creative workspace
              </h2>
              <p className="text-xs text-[#99929E] mt-1">
                Configure your next brand visual.
              </p>
            </div>

            <div className="w-10 h-10 rounded-lg bg-[#F0ECF8] flex items-center justify-center text-[#7962B4]">
              <WandSparkles size={20} />
            </div>
          </div>

          <div className="p-6 space-y-7">

            {/* Brand */}
            <div>
              <SectionLabel icon={Layers3} title="Select your brand" />

              <select
                value={brandId}
                onChange={e => setBrandId(e.target.value)}
                disabled={loadingBrands || brands.length === 0}
                className="field mt-3"
              >
                {loadingBrands ? (
                  <option>Loading brands...</option>
                ) : brands.length === 0 ? (
                  <option value="">No brands available</option>
                ) : (
                  brands.map(brand => (
                    <option key={brand.id} value={brand.id}>
                      {brand.name} — {brand.industry}
                    </option>
                  ))
                )}
              </select>

              {selectedBrand && (
                <div className="mt-3 p-3 bg-[#F8F6FB] rounded-lg flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[#504A57]">
                      {selectedBrand.name}
                    </p>
                    <p className="text-[10px] text-[#99929E] mt-1">
                      {selectedBrand.style || "Brand identity"}
                    </p>
                  </div>

                  <div className="flex gap-1">
                    {(selectedBrand.colors || []).map((color, i) => (
                      <span
                        key={i}
                        className="w-5 h-5 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Prompt */}
            <div>
              <SectionLabel icon={Sparkles} title="Describe your vision" />

              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                maxLength={2000}
                placeholder="Describe the image you want to create. Example: A premium editorial fashion campaign for a luxury streetwear brand, dramatic studio lighting, sophisticated composition, elegant typography-free visual..."
                className="field mt-3 min-h-40 resize-y leading-7"
              />

              <div className="flex justify-between mt-2">
                <span className="text-[10px] text-[#AAA3AF]">
                  Be descriptive for better results.
                </span>
                <span className="text-[10px] text-[#AAA3AF]">
                  {prompt.length}/2000
                </span>
              </div>

              <div className="flex flex-wrap gap-2 mt-4">
                {suggestions.map(item => (
                  <button
                    key={item}
                    onClick={() => setPrompt(item)}
                    className="px-3 py-2 border border-[#EAE6E0] rounded-lg text-[10px] text-[#827B88] hover:border-[#B8A9D9] hover:text-[#7059AC] transition"
                  >
                    + {item}
                  </button>
                ))}
              </div>
            </div>

            {/* Negative prompt */}
            <div>
              <SectionLabel
                icon={X}
                title="Negative prompt"
                optional
              />

              <textarea
                value={negativePrompt}
                onChange={e => setNegativePrompt(e.target.value)}
                placeholder="Unwanted elements: blurry, low quality, distorted objects, poor lighting..."
                className="field mt-3 min-h-24 resize-y"
              />
            </div>

            {/* Model */}
            <div>
              <SectionLabel icon={WandSparkles} title="AI model" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                {[
                  {
                    name: "FLUX 2 Klein 9B",
                    detail: "Cloudflare Workers AI"
                  },
                  {
                    name: "SDXL 1.0",
                    detail: "Requires RunPod"
                  }
                ].map(item => (
                  <button
                    key={item.name}
                    onClick={() => { setModel(item.name); setImageCount("1"); }}
                    className={`p-4 rounded-lg border text-left transition ${
                      model === item.name
                        ? "border-[#7962B4] bg-[#F8F6FB]"
                        : "border-[#EAE6E0] hover:border-[#B8A9D9]"
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className="text-sm font-semibold text-[#403A47]">
                        {item.name}
                      </span>

                      {model === item.name && (
                        <span className="text-[#7962B4]">
                          <Sparkles size={15} />
                        </span>
                      )}
                    </div>

                    <p className="text-[10px] text-[#99929E] mt-2">
                      {item.detail}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {/* Style */}
            <div>
              <SectionLabel icon={Palette} title="Visual style" />

              <select
                value={style}
                onChange={e => setStyle(e.target.value)}
                className="field mt-3"
              >
                {styles.map(item => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>

            {/* Aspect ratio */}
            <div>
              <SectionLabel icon={Maximize2} title="Image dimensions" />

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
                {ratios.map(item => (
                  <button
                    key={item.value}
                    onClick={() => setRatio(item.value)}
                    className={`p-3 rounded-lg border transition ${
                      ratio === item.value
                        ? "border-[#7962B4] bg-[#F8F6FB] text-[#7059AC]"
                        : "border-[#EAE6E0] text-[#827B88]"
                    }`}
                  >
                    <div className="flex justify-center mb-2">
                      <div
                        className={`border-2 rounded-sm border-current ${
                          item.value === "1:1" ? "w-5 h-5" :
                          item.value === "16:9" ? "w-7 h-4" :
                          item.value === "9:16" ? "w-4 h-7" :
                          "w-5 h-6"
                        }`}
                      />
                    </div>

                    <p className="text-xs font-semibold">
                      {item.value}
                    </p>
                    <p className="text-[10px] mt-1">{item.label}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Generation count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <SectionLabel icon={ImageIcon} title="Number of images" />
                <select
                  disabled={flux}
                  value={imageCount}
                  onChange={e => setImageCount(e.target.value)}
                  className="field mt-3"
                >
                  <option value="1">1 image</option>
                  <option value="2">2 images</option>
                  <option value="3">3 images</option>
                  <option value="4">4 images</option>
                </select>
              </div>

              <div>
                <SectionLabel icon={Maximize2} title="Resolution" />
                <select
                  value={resolution}
                  onChange={e => setResolution(e.target.value)}
                  className="field mt-3"
                >
                  <option value="1024">1024 × 1024</option>
                  <option value="768">768 × 768</option>
                  <option value="512">512 × 512</option>
                </select>
              </div>
            </div>

            {/* Advanced */}
            <div className="border border-[#EAE6E0] rounded-lg overflow-hidden">
              <button
                onClick={() => setAdvanced(!advanced)}
                className="w-full flex items-center justify-between p-4 text-sm text-[#504A57]"
              >
                <span className="flex items-center gap-2">
                  <SlidersHorizontal size={17} />
                  Advanced settings
                </span>
                <ChevronDown
                  size={17}
                  className={`transition ${advanced ? "rotate-180" : ""}`}
                />
              </button>

              {advanced && (
                <div className="p-4 pt-0 space-y-5">
                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span>Guidance scale</span>
                      <span>{guidance}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      step="0.5"
                      value={guidance}
                      onChange={e => setGuidance(Number(e.target.value))}
                      className="w-full accent-[#7962B4]"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-2">
                      <span>Inference steps</span>
                      <span>{flux ? 4 : steps}</span>
                    </div>
                    <input
                      type="range"
                      disabled={flux}
                      min={flux ? 4 : 10}
                      max="50"
                      value={flux ? 4 : steps}
                      onChange={e => setSteps(Number(e.target.value))}
                      className="w-full accent-[#7962B4]"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#504A57]">
                      Seed (optional)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={seed}
                      onChange={e => setSeed(e.target.value)}
                      placeholder="Random seed"
                      className="field mt-2"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Error */}
            {(error || historyError) && (
              <div role="alert" className="flex gap-3 items-start bg-amber-50 border border-amber-200 rounded-lg p-4">
                <AlertCircle size={19} className="text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-amber-900">
                    Generation unavailable
                  </p>
                  <p className="text-xs text-amber-800 mt-1 leading-5">
                    {error || historyError}
                  </p>
                </div>
              </div>
            )}

            {/* Generate */}
            <button
              onClick={handleGenerate}
              disabled={generating || loadingHistory || loadingBrands || brands.length === 0}
              className="w-full flex items-center justify-center gap-3 py-4 rounded-lg bg-[#7059AC] hover:bg-[#5F499A] text-white font-medium text-sm transition disabled:opacity-60"
            >
              {generating ? (
                <LoaderCircle size={19} className="animate-spin" />
              ) : (
                <Sparkles size={19} />
              )}

              Generate with AI
            </button>

            <p className="text-center text-[10px] text-[#AAA3AF]">
              {flux ? "Cloudflare generates one image per request." : "SDXL requires a configured RunPod service."}
            </p>
          </div>
        </section>

        {/* Right panel */}
        <aside className="space-y-5 min-w-0">

          <div className="bg-[#292631] text-white rounded-xl p-6">
            <div className="flex justify-between items-center">
              <span className="text-[10px] tracking-[2px] font-semibold text-[#C6B6F0]">
                BRAND INTELLIGENCE
              </span>
              <Sparkles size={18} className="text-[#C6B6F0]" />
            </div>

            <h3 className="font-serif text-2xl mt-6">
              Your brand.
              <br />
              Your imagination.
            </h3>

            <p className="text-xs text-[#C1BDC9] leading-6 mt-4">
              Create consistent visual identities using your brand
              personality, color palette and creative direction.
            </p>

            <div className="border-t border-white/10 mt-6 pt-5 flex justify-between">
              <span className="text-xs text-[#C1BDC9]">Selected model</span>
              <span className="text-xs font-semibold text-white">{model}</span>
            </div>
          </div>

          <div className="bg-white border border-[#EAE6E0] rounded-xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl text-[#302C36]">
                Generation preview
              </h3>
              <ImageIcon size={18} className="text-[#7962B4]" />
            </div>

            <div className="mt-5 aspect-square rounded-lg border border-dashed border-[#D8D0E6] bg-[#F8F6FB] flex flex-col items-center justify-center text-center p-6">
              {preview?.status === "COMPLETED" && preview.output_urls.length > 0 ? (
                <div className="grid gap-2 w-full overflow-auto">
                  {preview.output_urls.map((url, index) => (
                    <button key={url} onClick={() => downloadMedia(url, "brandforge-" + preview.id)} title="Download image">
                      <PrivateMedia url={url} alt={`Generated image ${index + 1}`} className="w-full rounded-lg object-contain" />
                      <Download size={16} />
                    </button>
                  ))}
                </div>
              ) : preview ? (
                <>
                  {isActive(preview) && <LoaderCircle size={25} className="animate-spin text-[#7962B4]" />}
                  <p className="text-sm font-semibold text-[#504A57] mt-4">{preview.status}</p>
                  {preview.error_message && <p className="text-xs text-[#99929E] mt-2">{preview.error_message}</p>}
                </>
              ) : (
                <>
                  <div className="w-14 h-14 rounded-full bg-white flex items-center justify-center text-[#7962B4]">
                    <ImageIcon size={25} />
                  </div>
                  <p className="text-sm font-semibold text-[#504A57] mt-4">Your canvas awaits</p>
                  <p className="text-xs text-[#99929E] mt-2 leading-5">
                    Generated images will appear here when ready.
                  </p>
                </>
              )}
            </div>

            <div className="mt-4 flex justify-between text-xs text-[#99929E]">
              <span>Aspect ratio</span>
              <span>{ratio}</span>
            </div>
          </div>

          <div className="bg-white border border-[#EAE6E0] rounded-xl p-5">
            <div className="flex items-center gap-2">
              <History size={17} className="text-[#7962B4]" />
              <h3 className="font-serif text-xl text-[#302C36]">
                Recent generations
              </h3>
            </div>

            {loadingHistory ? <p className="text-xs text-[#99929E] mt-3">Loading generation history...</p>
              : imageHistory.length ? (
                <ul className="mt-3 space-y-2">
                  {imageHistory.map(item => (
                    <li key={item.id} className="flex justify-between gap-2 border-b border-[#EAE6E0] py-2 text-xs text-[#504A57]">
                      <span className="truncate">{item.prompt}</span>
                      <span>{item.status}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-8">
                  <ImageIcon size={23} className="mx-auto text-[#C7C0CF]" />
                  <p className="text-xs text-[#99929E] mt-3">No generation history yet.</p>
                  <p className="text-[10px] text-[#AAA3AF] mt-1">Your future creations will appear here.</p>
                </div>
              )}
          </div>

        </aside>
      </div>
    </div>
  );
}

function SectionLabel({ icon: Icon, title, optional }) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={16} className="text-[#7962B4]" />
      <span className="text-xs font-semibold text-[#504A57]">
        {title}
      </span>
      {optional && (
        <span className="text-[10px] text-[#AAA3AF]">Optional</span>
      )}
    </div>
  );
}
