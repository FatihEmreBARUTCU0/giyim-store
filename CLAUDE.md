@AGENTS.md
# Proje: giyim-store

## Teknoloji Stack
- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS
- Supabase (PostgreSQL + Auth + Storage)
- Vercel (deploy)

## Klasör Yapısı
- app/ → sayfalar (App Router)
- app/api/ → backend API route'ları
- lib/ → yardımcı fonksiyonlar (supabase client vb.)
- components/ → tekrar kullanılan UI bileşenleri
- types/ → TypeScript tip tanımlamaları

## Veritabanı Tabloları
- categories: id, name, slug, created_at
- products: id, category_id, name, description, price, stock, image_url, is_active, created_at
- orders: id, user_id, total_amount, status, customer_email, customer_name, address, created_at
- order_items: id, order_id, product_id, quantity, unit_price
- product_reviews: id, product_id, user_id, user_name, rating, comment, created_at
- user_addresses: id, user_id, label, full_name, phone, city, district, street_address, postal_code, is_default, created_at

## Supabase Bağlantısı
- Client: lib/supabase.ts
- Env değişkenleri: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
- Secret key sadece API route'larında kullan, frontend'de asla

## Kodlama Kuralları
- Her zaman TypeScript kullan, tip tanımla
- Supabase sorgularında hata kontrolü yap (error check)
- Fiyatlar her zaman ₺ ile gösterilsin
- Tüm kullanıcıya görünen metinler Türkçe olsun
- Componentler küçük ve tek sorumluluklu olsun
- Tailwind ile stil yaz, harici CSS dosyası açma

## Güvenlik Kuralları
- SUPABASE_SECRET_KEY sadece app/api/ altındaki dosyalarda kullanılır
- Kullanıcıdan gelen veriler her zaman doğrulanır
- RLS Supabase tarafında aktif, buna güven ama frontend'de de kontrol et

## Tasarım
- Sade ve modern
- Beyaz arka plan, siyah/gri yazılar
- Mobil öncelikli tasarım (mobile-first)
- Ürün kartları: fotoğraf üstte, bilgiler altta