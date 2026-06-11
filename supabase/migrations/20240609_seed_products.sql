-- Üst Giyim
INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Oversize Hoodie', 'Kapüşonlu, geniş kesim sweatshirt', 649.90, 25,
  'https://images.unsplash.com/photo-1556821840-3a63f15732ce?w=500'
FROM categories c WHERE c.slug = 'ust-giyim';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Polo Yaka Tişört', 'Klasik polo yaka, slim fit', 399.90, 35,
  'https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=500'
FROM categories c WHERE c.slug = 'ust-giyim';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Çizgili Uzun Kol', 'Pamuklu çizgili uzun kollu tişört', 349.90, 40,
  'https://images.unsplash.com/photo-1618354691373-d851c5c3a990?w=500'
FROM categories c WHERE c.slug = 'ust-giyim';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Keten Gömlek', 'Yazlık keten kumaş gömlek', 549.90, 20,
  'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=500'
FROM categories c WHERE c.slug = 'ust-giyim';

-- Alt Giyim
INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Jogger Eşofman Altı', 'Pamuklu jogger kesim eşofman', 499.90, 30,
  'https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=500'
FROM categories c WHERE c.slug = 'alt-giyim';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Chino Pantolon', 'Slim fit chino pantolon', 599.90, 25,
  'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=500'
FROM categories c WHERE c.slug = 'alt-giyim';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Denim Şort', 'Yazlık denim şort', 349.90, 30,
  'https://images.unsplash.com/photo-1591195853828-11db59a44f43?w=500'
FROM categories c WHERE c.slug = 'alt-giyim';

-- Aksesuar
INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Bere', 'Yumuşak dokulu kışlık bere', 199.90, 50,
  'https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?w=500'
FROM categories c WHERE c.slug = 'aksesuar';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Deri Kemer', 'Hakiki deri klasik kemer', 299.90, 40,
  'https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=500'
FROM categories c WHERE c.slug = 'aksesuar';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Güneş Gözlüğü', 'UV korumalı güneş gözlüğü', 449.90, 20,
  'https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=500'
FROM categories c WHERE c.slug = 'aksesuar';

INSERT INTO products (category_id, name, description, price, stock, image_url)
SELECT c.id, 'Sırt Çantası', 'Su geçirmez günlük sırt çantası', 799.90, 15,
  'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500'
FROM categories c WHERE c.slug = 'aksesuar';
