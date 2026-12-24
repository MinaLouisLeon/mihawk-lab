#!/usr/bin/env node
// Uploads every file in courses/ to the private Supabase Storage bucket (D-014, D-025).
// courses/ is git-ignored; this script is the only way lessons leave the owner's machine.
//
// Needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and (optionally) SUPABASE_COURSES_BUCKET in .env.
// Usage: pnpm courses:upload [--dry-run]

import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve, sep } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = resolve(import.meta.dirname, "..");
const coursesDir = join(root, "courses");
const dryRun = process.argv.includes("--dry-run");

try {
  process.loadEnvFile(join(root, ".env"));
} catch {
  // No .env: fall back to variables already in the environment.
}

const contentTypes = {
  ".mdx": "text/markdown",
  ".md": "text/markdown",
  ".json": "application/json",
  ".mihawklab": "application/octet-stream", // .mihawkLab: endings are compared in small letters
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
};

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? listFiles(full) : [full];
  });
}

async function main() {
  let files;
  try {
    files = listFiles(coursesDir);
  } catch {
    throw new Error(`No courses/ folder at ${coursesDir}`);
  }
  console.log(`${files.length} file(s) in courses/${dryRun ? " (dry run)" : ""}`);

  if (dryRun) {
    for (const file of files) console.log(`  ${relative(coursesDir, file).split(sep).join("/")}`);
    return;
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
  const bucket = process.env.SUPABASE_COURSES_BUCKET || "courses";
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env (see .env.example).");
  }
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  let failed = 0;
  for (const file of files) {
    const key = relative(coursesDir, file).split(sep).join("/");
    const { error } = await supabase.storage.from(bucket).upload(key, readFileSync(file), {
      upsert: true,
      contentType: contentTypes[extname(file).toLowerCase()] ?? "application/octet-stream",
    });
    if (error) {
      failed++;
      console.error(`  failed  ${key}: ${error.message}`);
    } else {
      console.log(`  ok      ${key}`);
    }
  }
  if (failed) throw new Error(`${failed} file(s) failed to upload.`);
  console.log(`Uploaded to bucket "${bucket}".`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
