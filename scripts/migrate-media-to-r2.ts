import fs from "fs";
import path from "path";

// Load .env manually so the script works standalone without requiring dotenv
function loadDotEnv() {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadDotEnv();
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const deleteLocalAfter = args.includes("--delete-local");
  const limitArg = args.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : 500;

  const { getLocalMediaMigrationStats, migrateLocalMediaToR2 } = await import(
    "../src/lib/media-migration"
  );
  const { prisma } = await import("../src/lib/prisma");

  const before = await getLocalMediaMigrationStats();
  console.log("=== [R2 Migration] Current Media Stats ===");
  console.log(JSON.stringify(before, null, 2));

  if (!before.r2Configured) {
    console.error("ERROR: R2 env vars missing in .env");
    process.exit(1);
  }

  if (before.localAssets === 0 && before.untrackedLocalRefs === 0) {
    console.log("All media assets are already on Cloudflare R2!");
    await prisma.$disconnect();
    return;
  }

  console.log(
    `Starting migration (dryRun=${dryRun}, deleteLocalAfter=${deleteLocalAfter}, limit=${limit})...`
  );
  const result = await migrateLocalMediaToR2({
    dryRun,
    deleteLocalAfter,
    limit,
    switchCdnProvider: true,
  });

  console.log("=== [R2 Migration] Result ===");
  console.log(JSON.stringify(result, null, 2));

  const after = await getLocalMediaMigrationStats();
  console.log("=== [R2 Migration] Post-Migration Stats ===");
  console.log(JSON.stringify(after, null, 2));

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("[R2 Migration] Fatal error:", err);
  process.exit(1);
});
