import { readFileSync, writeFileSync } from "fs";

const OLLAMA_URL = "http://localhost:11434/api/generate";
const OLLAMA_MODEL = "qwen3.5"; // change to your vision model if different
const DATA_PATH = new URL("../src/data.ts", import.meta.url).pathname;

async function imageToBase64(url) {
  const res = await fetch(url);
  const buffer = await res.arrayBuffer();
  return Buffer.from(buffer).toString("base64");
}

async function generateLabels(base64Image) {
  const res = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: "Describe this image. Provide a short label (3-6 words) and a full sentence description.",
      images: [base64Image],
      stream: false,
      think: false,
      format: {
        type: "object",
        properties: {
          label: { type: "string" },
          description: { type: "string" },
        },
        required: ["label", "description"],
      },
    }),
  });
  const json = await res.json();
  return JSON.parse(json.response);
}

const src = readFileSync(DATA_PATH, "utf8");

// Parse image entries from the file
const imageRegex = /\{ id: "([^"]+)", url: "([^"]+)"([^}]*)\}/g;
const entries = [...src.matchAll(imageRegex)].map((m) => ({
  id: m[1],
  url: m[2],
}));

console.log(`Found ${entries.length} images. Generating labels...`);

let updated = src;

for (const { id, url } of entries) {
  console.log(`Processing ${id}...`);
  const base64 = await imageToBase64(url);
  const { label, description } = await generateLabels(base64);
  console.log(`  label: ${label}`);
  console.log(`  description: ${description}`);

  // Replace the entry to add/update label and description fields
  updated = updated.replace(
    new RegExp(`(\\{ id: "${id}", url: "[^"]+")([^}]*)(\\})`),
    `$1, label: "${label.replace(/"/g, '\\"')}", description: "${description.replace(/"/g, '\\"')}"$3`
  );
}

writeFileSync(DATA_PATH, updated, "utf8");
console.log("Done! data.ts updated with label and description fields.");
