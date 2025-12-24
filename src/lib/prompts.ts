import type { BatchSettings, PresetKey } from "./types";

const BASE_PROMPT = `You are editing a luxury villa photograph for a high-end real estate website.
Make the photo sunny, inviting, premium, and website-ready.
Improve exposure, white balance, contrast, clarity, and sky brightness if a sky is present.
Preserve architecture, proportions, materials, views, pool shapes, and landscaping layout.
Do NOT add or remove objects, furniture, or people.
Do NOT change windows, doors, or structures.
Keep the result photorealistic with clean light, no HDR halos, and no surreal lighting.
Interiors: warm natural light, clean whites, and realistic shadows.`;

const PRESET_PROMPTS: Record<PresetKey, string> = {
  "sunny-website":
    "Overall look: bright coastal sunshine, airy whites, balanced highlights, and crisp detail.",
  "golden-hour-luxury":
    "Overall look: gentle golden-hour warmth, soft highlights, rich materials, and luxe depth.",
  "crisp-modern":
    "Overall look: clean, modern clarity with neutral whites, sharp lines, and refined contrast.",
  "warm-interior":
    "Overall look: warm interior light, cozy ambience, accurate wood tones, and clean whites.",
  "pool-hero-shots":
    "Overall look: sparkling pool water, vivid sky, premium resort polish, and balanced reflections.",
  "twilight-realism":
    "Overall look: realistic twilight ambience with natural dusk gradients, subtle interior glow, balanced shadows, and true-to-life color.",
};

export const PRESET_LABELS: Record<PresetKey, string> = {
  "sunny-website": "Sunny Website",
  "golden-hour-luxury": "Golden Hour Luxury",
  "crisp-modern": "Crisp Modern",
  "warm-interior": "Warm Interior",
  "pool-hero-shots": "Pool Hero Shots",
  "twilight-realism": "Twilight Realism",
};

export function createStyleDescription(settings: BatchSettings): string {
  const preset = PRESET_PROMPTS[settings.preset];
  const strength =
    settings.strength <= 2
      ? "subtle"
      : settings.strength === 3
        ? "balanced"
        : settings.strength === 4
          ? "strong"
          : "bold";
  return `Style description: ${preset} Editing strength is ${strength}. Keep consistency across the full batch.`;
}

export function buildPrompt({
  settings,
  styleToken,
  styleDescription,
}: {
  settings: BatchSettings;
  styleToken: string;
  styleDescription: string;
}): string {
  return [
    BASE_PROMPT,
    PRESET_PROMPTS[settings.preset],
    styleDescription,
    `Batch style token: ${styleToken}.`,
    `Editing strength: ${settings.strength}/5.`,
    "Ensure every image in this batch shares the same lighting and color treatment.",
  ].join("\n");
}
