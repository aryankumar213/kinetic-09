import { getDb } from "./index";

async function main() {
  await getDb();
  console.log("KINETIC // 09 database initialized and seeded successfully.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
