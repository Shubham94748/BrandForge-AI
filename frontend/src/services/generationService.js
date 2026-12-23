
import API from "./api";

/** Use the existing authenticated generation API. */
export async function generateBrandImage(payload) {
  const { model, num_images, resolution, ...settings } = payload;
  const flux = model === "FLUX 2 Klein 9B";
  if (flux) delete settings.steps;
  const response = await API.post("/api/generations/image", {
    ...settings, model_name: flux ? "flux-2-klein-9b" : "sdxl",
    num_outputs: num_images, resolution: String(resolution),
  });
  return response.data;
}

export async function getGenerationHistory() {
  const response = await API.get("/api/generations/");
  return response.data;
}

