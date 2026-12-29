-- D24: giữ một ảnh đại diện cố định cho từng danh mục đã có.
ALTER TABLE categories ADD COLUMN image_asset_key text, ADD COLUMN image_url text;

WITH covers AS (
  SELECT DISTINCT ON (p.category_id) p.category_id, i.asset_key, i.url
  FROM products p JOIN product_images i ON i.product_id = p.id
  WHERE p.status = 'ACTIVE'
  ORDER BY p.category_id, p.created_at DESC, p.id, i.sort_order, i.id
)
UPDATE categories c
SET image_asset_key = covers.asset_key, image_url = covers.url
FROM covers WHERE covers.category_id = c.id;

UPDATE categories
SET image_asset_key = 'demo/product-preview', image_url = '/demo/product-preview.webp'
WHERE image_url IS NULL;

ALTER TABLE categories
  ALTER COLUMN image_asset_key SET NOT NULL,
  ALTER COLUMN image_url SET NOT NULL,
  ADD CONSTRAINT categories_image CHECK (
    btrim(image_asset_key) <> '' AND btrim(image_url) <> ''
  );
