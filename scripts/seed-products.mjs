import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env.local");

function loadEnv() {
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq);
    const value = trimmed.slice(eq + 1);
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !supabaseSecretKey) {
  console.error("Supabase env değişkenleri eksik.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseSecretKey);

const productsByCategory = {
  "ust-giyim": [
    {
      name: "Oversize Hoodie",
      description: "Kapüşonlu, geniş kesim sweatshirt",
      price: 649.9,
      stock: 25,
      image_url:
        "https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=500",
    },
    {
      name: "Polo Yaka Tişört",
      description: "Klasik polo yaka, slim fit",
      price: 399.9,
      stock: 35,
      image_url:
        "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=500",
    },
    {
      name: "Çizgili Uzun Kol",
      description: "Pamuklu çizgili uzun kollu tişört",
      price: 349.9,
      stock: 40,
      image_url:
        "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500",
    },
    {
      name: "Keten Gömlek",
      description: "Yazlık keten kumaş gömlek",
      price: 549.9,
      stock: 20,
      image_url:
        "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500",
    },
  ],
  "alt-giyim": [
    {
      name: "Jogger Eşofman Altı",
      description: "Pamuklu jogger kesim eşofman",
      price: 499.9,
      stock: 30,
      image_url:
        "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=500",
    },
    {
      name: "Chino Pantolon",
      description: "Slim fit chino pantolon",
      price: 599.9,
      stock: 25,
      image_url:
        "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=500",
    },
    {
      name: "Denim Şort",
      description: "Yazlık denim şort",
      price: 349.9,
      stock: 30,
      image_url:
        "https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=500",
    },
  ],
  aksesuar: [
    {
      name: "Bere",
      description: "Yumuşak dokulu kışlık bere",
      price: 199.9,
      stock: 50,
      image_url:
        "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=500",
    },
    {
      name: "Deri Kemer",
      description: "Hakiki deri klasik kemer",
      price: 299.9,
      stock: 40,
      image_url:
        "https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=500",
    },
    {
      name: "Güneş Gözlüğü",
      description: "UV korumalı güneş gözlüğü",
      price: 449.9,
      stock: 20,
      image_url:
        "https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500",
    },
    {
      name: "Sırt Çantası",
      description: "Su geçirmez günlük sırt çantası",
      price: 799.9,
      stock: 15,
      image_url:
        "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
    },
  ],
};

const { data: categories, error: categoriesError } = await supabase
  .from("categories")
  .select("id, slug, name");

if (categoriesError || !categories) {
  console.error("Kategoriler alınamadı:", categoriesError?.message);
  process.exit(1);
}

const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));
const rows = [];

for (const [slug, products] of Object.entries(productsByCategory)) {
  const categoryId = categoryMap.get(slug);
  if (!categoryId) {
    console.error(`Kategori bulunamadı: ${slug}`);
    process.exit(1);
  }
  for (const product of products) {
    rows.push({ ...product, category_id: categoryId, is_active: true });
  }
}

const { data: inserted, error: insertError } = await supabase
  .from("products")
  .insert(rows)
  .select("id, name, category_id");

if (insertError) {
  console.error("Ürünler eklenemedi:", insertError.message);
  process.exit(1);
}

console.log(`${inserted.length} ürün eklendi:`);
for (const product of inserted) {
  console.log(`  - ${product.name}`);
}
