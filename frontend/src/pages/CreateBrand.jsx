
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Palette,
  Building2,
  Users,
  Eye,
  LoaderCircle,
  Target,
  ShieldCheck,
  WandSparkles,
  CheckCircle2,
  Info,
} from "lucide-react";

import API from "../services/api";

const steps = [
  {
    title: "Brand information",
    subtitle: "The foundation of your identity",
    description: "Start with the essentials. Give your brand a name and a place in the market.",
    icon: Building2,
  },
  {
    title: "Target audience",
    subtitle: "Know who you're creating for",
    description: "Describe the people your brand wants to connect with.",
    icon: Users,
  },
  {
    title: "Brand personality",
    subtitle: "Give your brand its character",
    description: "Choose a visual direction that communicates your brand's personality.",
    icon: WandSparkles,
  },
  {
    title: "Visual identity",
    subtitle: "Set the visual foundation",
    description: "Choose colors that will guide your future brand assets.",
    icon: Palette,
  },
  {
    title: "Review & create",
    subtitle: "One last look before creation",
    description: "Review your choices and create your brand identity.",
    icon: Eye,
  },
];

const industries = [
  "Fashion",
  "Technology",
  "Beauty & Cosmetics",
  "Food & Beverage",
  "Healthcare",
  "Education",
  "Finance",
  "Travel & Hospitality",
  "Fitness & Wellness",
  "E-commerce",
  "Other",
];

const styles = [
  {
    name: "Minimal Luxury",
    description: "Refined, understated and timeless.",
    tag: "Elegant",
  },
  {
    name: "Modern & Minimal",
    description: "Clean layouts and purposeful simplicity.",
    tag: "Clean",
  },
  {
    name: "Bold & Contemporary",
    description: "Confident, expressive and distinctive.",
    tag: "Bold",
  },
  {
    name: "Elegant & Classic",
    description: "Heritage-inspired and sophisticated.",
    tag: "Classic",
  },
  {
    name: "Playful & Creative",
    description: "Colorful, expressive and imaginative.",
    tag: "Creative",
  },
  {
    name: "Professional & Corporate",
    description: "Structured, credible and dependable.",
    tag: "Professional",
  },
  {
    name: "Organic & Natural",
    description: "Earthy, authentic and approachable.",
    tag: "Natural",
  },
  {
    name: "Futuristic",
    description: "Experimental and forward-looking.",
    tag: "Future",
  },
];

const tones = [
  "Professional",
  "Friendly",
  "Luxury",
  "Playful",
  "Confident",
  "Innovative",
  "Trustworthy",
];

const initialForm = {
  name: "",
  industry: "",
  audience: "",
  personality: "",
  style: "",
  description: "",
  category: "",
  tone: "",
  positioning: "",
  colors: ["#171717", "#FFFFFF", "#C8A96A"],
};

const inputClass =
  "w-full rounded-xl border border-[#E8E3DC] bg-[#FDFCFA] px-4 py-3.5 text-sm text-[#302C36] placeholder:text-[#AAA3AA] outline-none transition focus:border-[#8B75BD] focus:ring-4 focus:ring-[#8B75BD]/10";

export default function CreateBrand() {
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(initialForm);
  const [logo, setLogo] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const progress = ((step + 1) / steps.length) * 100;
  const currentStep = steps[step];
  const StepIcon = currentStep.icon;

  const update = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
    setError("");
  };

  const updateColor = (index, value) => {
    setForm((previous) => ({
      ...previous,
      colors: previous.colors.map((color, i) =>
        i === index ? value : color
      ),
    }));
  };

  const validateStep = () => {
    if (step === 0) {
      if (!form.name.trim()) {
        setError("Please enter a brand name.");
        return false;
      }

      if (!form.industry) {
        setError("Please select your industry.");
        return false;
      }
    }

    if (step === 1 && !form.audience.trim()) {
      setError("Please describe your target audience.");
      return false;
    }

    if (step === 2 && !form.style) {
      setError("Please choose a brand style.");
      return false;
    }

    setError("");
    return true;
  };

  const goNext = () => {
    if (!validateStep()) return;

    setStep((previous) => Math.min(previous + 1, steps.length - 1));
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goBack = () => {
    setStep((previous) => Math.max(previous - 1, 0));
    setError("");
  };

  const goToStep = (index) => {
    if (index >= step || saving) return;

    setStep(index);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const createBrand = async () => {
    if (saving || !validateStep()) return;

    setSaving(true);
    setError("");

    try {
      // Keep this payload aligned with the confirmed FastAPI schema.
      const payload = {
        name: form.name.trim(),
        industry: form.industry,
        audience: form.audience.trim(),
        personality: form.personality,
        style: form.style,
        colors: form.colors,
        description: form.description, category: form.category, tone: form.tone, positioning: form.positioning,
      };

      const response = await API.post("/api/brands/", payload);

      if (logo) {
        const data = new FormData(); data.append("image", logo); data.append("kind", "logo");
        try { await API.post(`/api/brands/${response.data.id}/assets`, data, { headers: { "Content-Type": "multipart/form-data" } }); }
        catch { navigate(`/brands/${response.data.id}`, { state: { notice: "Brand saved, but logo upload failed. Upload it again here." } }); return; }
      }
      navigate("/brands", {
        replace: false,
        state: {
          created: true,
          brandName: response.data?.name || form.name.trim(),
        },
      });
    } catch (err) {
      const detail = err.response?.data?.detail;

      setError(
        typeof detail === "string"
          ? detail
          : "We couldn't create your brand. Please check your connection and try again."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-8 pb-12">

      {/* Page heading */}
      <header className="space-y-5">
        <button
          type="button"
          onClick={() => navigate("/brands")}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#89828C] transition hover:text-[#7059AC]"
        >
          <ArrowLeft size={15} />
          Back to My Brands
        </button>

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-px w-7 bg-[#8B75BD]" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#806AAE]">
                Brand creation studio
              </span>
            </div>

            <h1 className="font-serif text-3xl tracking-tight text-[#302C36] sm:text-4xl lg:text-[42px]">
              Create your brand<span className="text-[#806AAE]">.</span>
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#8C858F]">
              Build the foundation of a distinctive identity. Define your
              audience, personality and visual direction in a few simple steps.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[#EAE5DE] bg-white px-4 py-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F1EDF7] text-[#806AAE]">
              <Sparkles size={17} />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#403A47]">
                Your creative journey
              </p>
              <p className="mt-1 text-[11px] text-[#9A939C]">
                A clear identity starts here
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Progress and step navigation */}
      <section className="rounded-2xl border border-[#EAE5DE] bg-white p-5 shadow-[0_8px_30px_rgba(48,44,54,0.025)] sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#A19AA3]">
              Your progress
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#403A47]">
              Step {step + 1} <span className="font-normal text-[#A19AA3]">of 5</span>
            </p>
          </div>

          <p className="text-sm font-semibold tabular-nums text-[#806AAE]">
            {Math.round(progress)}%
          </p>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#F0EDF1]">
          <div
            className="h-full rounded-full bg-[#806AAE] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="mt-6 grid grid-cols-5 gap-1 sm:gap-3">
          {steps.map((item, index) => {
            const Icon = item.icon;
            const active = index === step;
            const completed = index < step;

            return (
              <button
                key={item.title}
                type="button"
                onClick={() => goToStep(index)}
                disabled={index > step || saving}
                aria-current={active ? "step" : undefined}
                className="group flex min-w-0 flex-col items-center gap-2 text-center disabled:cursor-not-allowed"
              >
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border transition-all sm:h-10 sm:w-10 ${
                    active
                      ? "border-[#806AAE] bg-[#806AAE] text-white shadow-[0_4px_12px_rgba(128,106,174,0.22)]"
                      : completed
                      ? "border-[#D9D0E9] bg-[#F2EEF8] text-[#806AAE]"
                      : "border-[#EAE5DE] bg-[#FAF9F7] text-[#B2ABB4]"
                  }`}
                >
                  {completed ? <Check size={17} /> : <Icon size={16} />}
                </span>

                <span
                  className={`hidden text-[10px] font-medium sm:block ${
                    active ? "text-[#7059AC]" : completed ? "text-[#6F6680]" : "text-[#AAA3AC]"
                  }`}
                >
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_290px]">

        {/* Form card */}
        <section className="overflow-hidden rounded-2xl border border-[#EAE5DE] bg-white shadow-[0_8px_30px_rgba(48,44,54,0.025)]">

          <div className="border-b border-[#F0ECE7] px-6 py-6 sm:px-8 sm:py-7">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F1EDF7] text-[#806AAE]">
                <StepIcon size={21} strokeWidth={1.7} />
              </div>

              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#9B91A8]">
                  Step 0{step + 1}
                </p>
                <h2 className="mt-1 font-serif text-2xl text-[#302C36]">
                  {currentStep.title}
                </h2>
                <p className="mt-1 text-xs text-[#96909A]">
                  {currentStep.subtitle}
                </p>
              </div>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-6 text-[#8D8690]">
              {currentStep.description}
            </p>
          </div>

          <div className="min-h-[390px] px-6 py-7 sm:px-8 sm:py-8">

            {/* STEP 1 */}
            {step === 0 && (
              <div className="max-w-2xl space-y-7">
                <Field label="Brand name" required hint="Choose a name your customers can remember.">
                  <input
                    className={inputClass}
                    placeholder="e.g. UrbanWear"
                    value={form.name}
                    maxLength={80}
                    onChange={(e) => update("name", e.target.value)}
                  />
                  <p className="mt-2 text-right text-[10px] text-[#AAA3AC]">
                    {form.name.length}/80
                  </p>
                </Field>

                <Field label="Industry" required hint="Choose the category that best describes your business.">
                  <select
                    className={inputClass}
                    value={form.industry}
                    onChange={(e) => update("industry", e.target.value)}
                  >
                    <option value="">Select your industry</option>
                    {industries.map((industry) => (
                      <option key={industry} value={industry}>
                        {industry}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Category"><input className={inputClass} maxLength={100} value={form.category} onChange={e => update("category", e.target.value)} /></Field>
                <Field label="Brand description"><textarea className={inputClass} maxLength={2000} value={form.description} onChange={e => update("description", e.target.value)} /></Field>
                <Field label="Logo (optional)"><input className={inputClass} type="file" accept="image/png,image/jpeg,image/webp" onChange={e => setLogo(e.target.files[0] || null)} /></Field>
                <div className="flex gap-3 rounded-xl border border-[#EAE4F2] bg-[#F8F6FB] p-4">
                  <Info size={17} className="mt-0.5 shrink-0 text-[#806AAE]" />
                  <p className="text-xs leading-6 text-[#777080]">
                    Your brand name and industry will help establish the
                    context for future AI-generated brand assets.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 2 */}
            {step === 1 && (
              <div className="max-w-2xl space-y-7">
                <Field
                  label="Describe your ideal customers"
                  required
                  hint="Think about their age, interests, needs and lifestyle."
                >
                  <textarea
                    className={`${inputClass} min-h-[155px] resize-y leading-7`}
                    placeholder="Example: Young adults aged 18–30 who appreciate modern fashion, quality and affordable luxury."
                    value={form.audience}
                    maxLength={1000}
                    onChange={(e) => update("audience", e.target.value)}
                  />
                  <p className="mt-2 text-right text-[10px] text-[#AAA3AC]">
                    {form.audience.length}/1000
                  </p>
                </Field>

                <div>
                  <p className="mb-3 text-xs font-semibold text-[#504A57]">
                    Need a starting point?
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {[
                      "Young adults",
                      "Working professionals",
                      "Families",
                      "Entrepreneurs",
                      "Students",
                      "Luxury consumers",
                    ].map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => update("audience", item)}
                        className="rounded-lg border border-[#EAE5DE] bg-white px-3 py-2 text-[11px] text-[#827B88] transition hover:border-[#B9A9D7] hover:bg-[#F8F6FB] hover:text-[#7059AC]"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-[10px] text-[#AAA3AC]">
                    Selecting a suggestion replaces your current audience description.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 3 */}
            {step === 2 && (
              <div className="space-y-8">
                <Field
                  label="Choose your brand's visual style"
                  required
                  hint="Select the direction that best represents your brand."
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {styles.map((item) => {
                      const selected = form.style === item.name;

                      return (
                        <button
                          key={item.name}
                          type="button"
                          onClick={() => update("style", item.name)}
                          aria-pressed={selected}
                          className={`relative rounded-xl border p-4 text-left transition-all ${
                            selected
                              ? "border-[#806AAE] bg-[#F8F5FC] shadow-[0_0_0_1px_rgba(128,106,174,0.12)]"
                              : "border-[#EAE5DE] bg-white hover:border-[#C8BCE0] hover:bg-[#FDFCFE]"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-[#403A47]">
                                {item.name}
                              </p>
                              <p className="mt-2 text-[11px] leading-5 text-[#928B95]">
                                {item.description}
                              </p>
                            </div>

                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#806AAE] bg-[#806AAE] text-white"
                                  : "border-[#DED8E0] text-transparent"
                              }`}
                            >
                              <Check size={12} />
                            </span>
                          </div>

                          <span className="mt-4 inline-flex rounded-md bg-[#F3F0F5] px-2 py-1 text-[9px] font-medium uppercase tracking-wider text-[#81768F]">
                            {item.tag}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <div className="grid grid-cols-1 gap-5 border-t border-[#F0ECE7] pt-6 sm:grid-cols-2">
                  <Field label="Brand personality" hint="Optional">
                    <input className={inputClass} maxLength={100} value={form.personality}
                      placeholder="e.g. Warm and confident" onChange={e => update("personality", e.target.value)} />
                  </Field>
                  <Field label="Communication tone" hint="Optional">
                    <select
                      className={inputClass}
                      value={form.tone}
                      onChange={(e) => update("tone", e.target.value)}
                    >
                      <option value="">Choose a tone</option>
                      {tones.map((tone) => (
                        <option key={tone} value={tone}>
                          {tone}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Market positioning" hint="Optional">
                    <input
                      className={inputClass}
                      placeholder="e.g. Affordable premium fashion"
                      value={form.positioning}
                      maxLength={150}
                      onChange={(e) => update("positioning", e.target.value)}
                    />
                  </Field>
                </div>

                <div className="flex gap-3 rounded-xl border border-[#EEE8F4] bg-[#FAF8FC] p-4">
                  <Info size={17} className="mt-0.5 shrink-0 text-[#806AAE]" />
                  <p className="text-xs leading-6 text-[#777080]">
                    Personality, tone and positioning are saved in Brand Kit and used in AI Studio.
                  </p>
                </div>
              </div>
            )}

            {/* STEP 4 */}
            {step === 3 && (
              <div className="max-w-2xl space-y-7">
                <div>
                  <h3 className="text-sm font-semibold text-[#403A47]">
                    Your brand color palette
                  </h3>
                  <p className="mt-1 text-xs leading-6 text-[#96909A]">
                    Choose three complementary colors to guide your visual identity.
                  </p>
                </div>

                {[
                  {
                    label: "Primary color",
                    description: "Your main brand color.",
                  },
                  {
                    label: "Secondary color",
                    description: "Supports your primary color.",
                  },
                  {
                    label: "Accent color",
                    description: "Adds contrast and personality.",
                  },
                ].map((item, index) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-4 rounded-xl border border-[#EAE5DE] bg-[#FDFCFA] p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#403A47]">
                        {item.label}
                      </p>
                      <p className="mt-1 text-[11px] text-[#96909A]">
                        {item.description}
                      </p>
                      <p className="mt-2 font-mono text-[11px] text-[#807889]">
                        {form.colors[index]}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <span
                        className="h-10 w-10 rounded-lg border border-black/10 shadow-sm"
                        style={{ backgroundColor: form.colors[index] }}
                      />
                      <input
                        type="color"
                        value={form.colors[index]}
                        onChange={(e) => updateColor(index, e.target.value)}
                        aria-label={item.label}
                        className="h-10 w-10 cursor-pointer rounded-lg border border-[#EAE5DE] bg-white p-1"
                      />
                    </div>
                  </div>
                ))}

                <div className="overflow-hidden rounded-xl border border-[#EAE5DE]">
                  <div className="flex items-center justify-between border-b border-[#F0ECE7] bg-white px-4 py-3">
                    <div>
                      <p className="text-xs font-semibold text-[#403A47]">
                        Live palette preview
                      </p>
                      <p className="mt-1 text-[10px] text-[#A19AA3]">
                        Your selected brand colors
                      </p>
                    </div>
                    <Palette size={17} className="text-[#806AAE]" />
                  </div>

                  <div className="flex h-24">
                    {form.colors.map((color, index) => (
                      <div
                        key={index}
                        className="flex-1 transition-colors duration-200"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>

                  <div className="grid grid-cols-3 bg-[#FDFCFA]">
                    {form.colors.map((color, index) => (
                      <div key={index} className="border-r border-[#F0ECE7] px-2 py-3 text-center last:border-r-0">
                        <p className="text-[9px] uppercase tracking-wider text-[#A19AA3]">
                          {["Primary", "Secondary", "Accent"][index]}
                        </p>
                        <p className="mt-1 font-mono text-[10px] text-[#665E6D]">
                          {color}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 5 */}
            {step === 4 && (
              <div className="space-y-6">
                <div className="overflow-hidden rounded-xl border border-[#EAE5DE] bg-[#F9F7FA]">
                  <div className="border-b border-[#EAE5DE] px-5 py-5 sm:px-6">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#806AAE]">
                      Brand identity preview
                    </p>
                    <h3 className="mt-3 break-words font-serif text-3xl text-[#302C36]">
                      {form.name || "Your brand name"}
                    </h3>
                    <p className="mt-2 text-xs text-[#88818C]">
                      {form.industry || "Industry"} <span className="mx-1.5">/</span>
                      {form.style || "Visual style"}
                    </p>
                  </div>

                  <div className="flex h-16">
                    {form.colors.map((color, index) => (
                      <div
                        key={index}
                        className="flex-1"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <ReviewRow label="Brand name" value={form.name} />
                  <ReviewRow label="Industry" value={form.industry} />
                  <ReviewRow label="Category" value={form.category} />
                  <ReviewRow label="Description" value={form.description} />
                  <ReviewRow label="Logo" value={logo?.name} />
                  <ReviewRow label="Target audience" value={form.audience} />
                  <ReviewRow label="Visual style" value={form.style} />
                  <ReviewRow label="Brand personality" value={form.personality} />
                  <ReviewRow label="Communication tone" value={form.tone || "Not specified"} />
                  <ReviewRow label="Market positioning" value={form.positioning || "Not specified"} />
                  <ReviewRow
                    label="Brand colors"
                    value={form.colors.join("  ·  ")}
                  />
                </div>

                <div className="flex gap-3 rounded-xl border border-[#EAE5DE] bg-[#FDFCFA] p-4">
                  <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#806AAE]" />
                  <div>
                    <p className="text-xs font-semibold text-[#504A57]">
                      Ready to create your brand?
                    </p>
                    <p className="mt-1 text-xs leading-6 text-[#918A94]">
                      Your brand information, palette, tone and positioning will be saved to your account.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Error state */}
          {error && (
            <div
              role="alert"
              className="mx-6 mb-5 flex items-start gap-3 rounded-xl border border-[#F1D8D8] bg-[#FFF7F6] p-4 text-xs leading-5 text-[#A44848] sm:mx-8"
            >
              <Info size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          {/* Footer navigation */}
          <footer className="flex items-center justify-between gap-3 border-t border-[#F0ECE7] bg-[#FDFCFA] px-6 py-5 sm:px-8">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0 || saving}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E7E1DA] bg-white px-4 py-3 text-xs font-medium text-[#77707B] transition hover:bg-[#F7F4F8] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeft size={15} />
              Back
            </button>

            {step < steps.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7059AC] px-5 py-3 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(112,89,172,0.16)] transition hover:bg-[#604A99] focus:outline-none focus:ring-4 focus:ring-[#806AAE]/20"
              >
                Continue
                <ArrowRight size={15} />
              </button>
            ) : (
              <button
                type="button"
                onClick={createBrand}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#7059AC] px-5 py-3 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(112,89,172,0.16)] transition hover:bg-[#604A99] focus:outline-none focus:ring-4 focus:ring-[#806AAE]/20 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Creating brand...
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    Create brand
                  </>
                )}
              </button>
            )}
          </footer>
        </section>

        {/* Right information panel */}
        <aside className="space-y-5">

          <div className="relative overflow-hidden rounded-2xl bg-[#292631] p-6 text-white">
            <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full border border-white/10" />
            <div className="absolute -right-5 -top-5 h-24 w-24 rounded-full border border-white/10" />

            <div className="relative">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.07] text-[#C9B9EF]">
                <Sparkles size={19} />
              </div>

              <p className="mt-6 font-serif text-2xl leading-snug">
                Build something
                <br />
                memorable.
              </p>

              <p className="mt-3 text-xs leading-6 text-[#C5C0CD]">
                A thoughtful brand foundation helps keep your future AI-generated
                visuals consistent, recognizable and aligned with your identity.
              </p>

              <div className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4">
                <CheckCircle2 size={15} className="text-[#C9B9EF]" />
                <span className="text-[10px] text-[#D4CFDB]">
                  Five steps to your brand foundation
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE5DE] bg-white p-5">
            <div className="flex items-center gap-2">
              <Target size={16} className="text-[#806AAE]" />
              <h3 className="text-sm font-semibold text-[#403A47]">
                Creation guide
              </h3>
            </div>

            <div className="mt-5 space-y-5">
              {[
                "Choose a memorable brand name.",
                "Understand your ideal customers.",
                "Define a consistent visual personality.",
                "Select complementary brand colors.",
              ].map((item, index) => (
                <div key={item} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F1EDF7] text-[10px] font-semibold text-[#806AAE]">
                    0{index + 1}
                  </span>
                  <p className="pt-0.5 text-xs leading-5 text-[#817A85]">
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE5DE] bg-white p-5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-[#9B91A8]">
              Current step
            </p>

            <p className="mt-3 font-serif text-3xl text-[#302C36]">
              0{step + 1}<span className="text-[#B9B1BD]"> / 05</span>
            </p>

            <div className="mt-3 h-1 overflow-hidden rounded-full bg-[#F0EDF1]">
              <div
                className="h-full rounded-full bg-[#806AAE] transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <p className="mt-3 text-xs font-medium text-[#6E6675]">
              {currentStep.title}
            </p>
            <p className="mt-1 text-[11px] leading-5 text-[#A09AA3]">
              {currentStep.subtitle}
            </p>
          </div>

          <p className="px-2 text-center text-[10px] leading-5 text-[#A7A0A9]">
            Your brand information is submitted through your existing secure API.
          </p>
        </aside>
      </div>
    </div>
  );
}

function Field({ label, required, hint, children }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-semibold text-[#504A57]">
        {label}
        {required && <span className="ml-1 text-[#806AAE]">*</span>}
      </label>

      {children}

      {hint && (
        <p className="mt-2 text-[10px] leading-5 text-[#A19AA3]">
          {hint}
        </p>
      )}
    </div>
  );
}

function ReviewRow({ label, value }) {
  return (
    <div className="flex flex-col justify-between gap-2 border-b border-[#F0ECE7] py-3 last:border-b-0 sm:flex-row sm:items-start">
      <span className="text-xs text-[#99929E]">{label}</span>
      <span className="break-words text-sm text-[#403A47] sm:max-w-[65%] sm:text-right">
        {value || "Not specified"}
      </span>
    </div>
  );
}
