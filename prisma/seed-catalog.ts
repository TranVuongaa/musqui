/** Explicit demo catalog only. Never creates Generation or Publication jobs. */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { lockWorkspace, TX } from "@/lib/data/catalog";

const samples = [
  { sku: "DEMO-COFFEE", name: "Demo · Morning coffee", price: "185000", image: "coffee", description: "Demo product · 250 g roasted coffee. Replace the placeholder photo before generating ads." },
  { sku: "DEMO-PERFUME", name: "Demo · Amber perfume", price: "690000", image: "perfume", description: "Demo product · 50 ml fragrance. Example price and product details for exploring the catalog." },
  { sku: "DEMO-HEADPHONES", name: "Demo · Everyday headphones", price: "1290000", image: "headphones", description: "Demo product · wireless headphones. Replace these sample details with your actual product specifications." },
];
async function main() {
  const userId = process.env.SEED_USER_ID;
  if (!userId || !/^user_[A-Za-z0-9_]+$/.test(userId)) throw new Error("Set SEED_USER_ID to the intended Clerk user.");
  const caller = { userId, workspaceId: userId, kind: "personal" as const };
  const counts = await prisma.$transaction(async tx => {
    await lockWorkspace(tx, caller);
    let products = 0, campaigns = 0;
    for (const sample of samples) {
      // Existing sample mapping is display-only. These are explicitly fixture dimensions.
      const photo = { publicId: `sample/${userId}/${sample.image}`, cloudinaryAssetId: `demo-${sample.sku}`, width: 800, height: 800, bytes: 1, format: "jpg" };
      const existing = await tx.product.findUnique({ where: { workspaceId_sku: { workspaceId: userId, sku: sample.sku } } });
      if (existing) continue;
      const product = await tx.product.create({ data: { workspaceId: userId, userId, sku: sample.sku, name: sample.name, description: sample.description, price: sample.price, currency: "VND", photo } });
      products++;
      await tx.campaign.create({ data: { workspaceId: userId, userId, productId: product.id, title: `${sample.name} · Launch draft`, copyId: randomUUID(), idempotencyKey: `demo-catalog:${sample.sku}`, snapshot: { name: sample.name, sku: sample.sku, description: sample.description, price: sample.price, currency: "VND", photo } } });
      campaigns++;
    }
    return { products, campaigns };
  }, { ...TX, timeout: 30_000 });
  console.log(`Created ${counts.products} demo products and ${counts.campaigns} draft campaigns. Existing products were preserved.`);
}
main().catch(() => { console.error("Catalog seed failed. Check the target user, migrations and database connection."); process.exitCode = 1; }).finally(() => prisma.$disconnect());
