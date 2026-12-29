BEGIN;
CREATE TABLE "main_categories" (
  "name" TEXT PRIMARY KEY CHECK ("name" IN ('NAM','NỮ'))
);
INSERT INTO "main_categories" VALUES ('NAM'),('NỮ');
-- Giữ nguyên ID danh mục cũ và tất cả FK sản phẩm.
ALTER TABLE "categories" ADD COLUMN "parent" TEXT;
UPDATE "categories" SET "parent" = CASE WHEN "slug" ~ '(^|-)nu(-|$)' OR lower("name") ~ '(^| )nữ( |$)' THEN 'NỮ' ELSE 'NAM' END;
ALTER TABLE "categories" ALTER COLUMN "parent" SET NOT NULL,
 ADD CONSTRAINT "categories_parent_fkey" FOREIGN KEY ("parent") REFERENCES "main_categories"("name") ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX "categories_parent_is_active_idx" ON "categories"("parent","is_active");
CREATE TABLE "collections" (
 "id" UUID PRIMARY KEY,
 "name" TEXT NOT NULL CHECK (length(trim("name")) BETWEEN 1 AND 160),
 "slug" TEXT NOT NULL CHECK ("slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 "is_active" BOOLEAN NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");
CREATE TABLE "product_collections" (
 "product_id" UUID NOT NULL,
 "collection_id" UUID NOT NULL,
 PRIMARY KEY ("product_id","collection_id"),
 FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
 FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE RESTRICT ON UPDATE RESTRICT
);
CREATE INDEX "product_collections_collection_id_product_id_idx" ON "product_collections"("collection_id","product_id");
COMMIT;
