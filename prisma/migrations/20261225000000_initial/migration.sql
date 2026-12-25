BEGIN;

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('CUSTOMER', 'STAFF', 'ADMIN');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('ACTIVE', 'DISABLED');

-- CreateEnum
CREATE TYPE "product_status" AS ENUM ('DRAFT', 'ACTIVE', 'HIDDEN');

-- CreateEnum
CREATE TYPE "order_status" AS ENUM ('PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED', 'RETURNING', 'RETURNED');

-- CreateEnum
CREATE TYPE "payment_status" AS ENUM ('UNPAID', 'PAID');

-- CreateEnum
CREATE TYPE "movement_kind" AS ENUM ('RECEIPT', 'ADJUSTMENT', 'SALE', 'CANCEL', 'RETURN');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT,
    "role" "user_role" NOT NULL DEFAULT 'CUSTOMER',
    "status" "user_status" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "password_resets" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "password_resets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "products" (
    "id" UUID NOT NULL,
    "category_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "material" TEXT,
    "size_guide" JSONB,
    "price_vnd" BIGINT NOT NULL,
    "status" "product_status" NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "colors" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "hex" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "colors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sizes" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sizes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_variants" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "color_id" UUID NOT NULL,
    "size_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_images" (
    "id" UUID NOT NULL,
    "product_id" UUID NOT NULL,
    "color_id" UUID,
    "asset_key" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "alt_text" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "product_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carts" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "version" BIGINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_items" (
    "id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "quantity" INTEGER NOT NULL,
    "seen_price_vnd" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cart_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cart_merges" (
    "id" UUID NOT NULL,
    "cart_id" UUID NOT NULL,
    "merge_key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cart_merges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "orders" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "request_key" TEXT NOT NULL,
    "request_hash" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "shipping_address" TEXT NOT NULL,
    "note" TEXT,
    "subtotal_vnd" BIGINT NOT NULL,
    "shipping_fee_vnd" BIGINT NOT NULL,
    "total_vnd" BIGINT NOT NULL,
    "status" "order_status" NOT NULL DEFAULT 'PENDING',
    "payment_status" "payment_status" NOT NULL DEFAULT 'UNPAID',
    "paid_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_items" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "sku" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "unit_price_vnd" BIGINT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "restocked_qty" INTEGER NOT NULL DEFAULT 0,
    "return_note" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_status_history" (
    "id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "step_no" INTEGER NOT NULL,
    "from_status" "order_status",
    "to_status" "order_status" NOT NULL,
    "actor_id" UUID NOT NULL,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "inventories" (
    "variant_id" UUID NOT NULL,
    "available_qty" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventories_pkey" PRIMARY KEY ("variant_id")
);

-- CreateTable
CREATE TABLE "inventory_movements" (
    "id" UUID NOT NULL,
    "variant_id" UUID NOT NULL,
    "order_item_id" UUID,
    "kind" "movement_kind" NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT,
    "actor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_token_hash_key" ON "sessions"("token_hash");

-- CreateIndex
CREATE INDEX "sessions_user_id_expires_at_idx" ON "sessions"("user_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "password_resets_token_hash_key" ON "password_resets"("token_hash");

-- CreateIndex
CREATE INDEX "password_resets_user_id_expires_at_idx" ON "password_resets"("user_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "categories_slug_key" ON "categories"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "products_slug_key" ON "products"("slug");

-- CreateIndex
CREATE INDEX "products_category_id_status_price_vnd_id_idx" ON "products"("category_id", "status", "price_vnd", "id");

-- CreateIndex
CREATE UNIQUE INDEX "colors_code_key" ON "colors"("code");

-- CreateIndex
CREATE UNIQUE INDEX "sizes_code_key" ON "sizes"("code");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_sku_key" ON "product_variants"("sku");

-- CreateIndex
CREATE INDEX "product_variants_color_id_size_id_product_id_idx" ON "product_variants"("color_id", "size_id", "product_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_variants_product_id_color_id_size_id_key" ON "product_variants"("product_id", "color_id", "size_id");

-- CreateIndex
CREATE UNIQUE INDEX "product_images_asset_key_key" ON "product_images"("asset_key");

-- CreateIndex
CREATE INDEX "product_images_product_id_color_id_sort_order_id_idx" ON "product_images"("product_id", "color_id", "sort_order", "id");

-- CreateIndex
CREATE UNIQUE INDEX "carts_user_id_key" ON "carts"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_items_cart_id_variant_id_key" ON "cart_items"("cart_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "cart_merges_cart_id_merge_key_key" ON "cart_merges"("cart_id", "merge_key");

-- CreateIndex
CREATE UNIQUE INDEX "orders_code_key" ON "orders"("code");

-- CreateIndex
CREATE INDEX "orders_user_id_created_at_idx" ON "orders"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "orders_status_created_at_idx" ON "orders"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "orders_created_at_idx" ON "orders"("created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "orders_user_id_request_key_key" ON "orders"("user_id", "request_key");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_order_id_variant_id_key" ON "order_items"("order_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_items_id_variant_id_key" ON "order_items"("id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_status_history_order_id_step_no_key" ON "order_status_history"("order_id", "step_no");

-- CreateIndex
CREATE INDEX "inventory_movements_variant_id_created_at_id_idx" ON "inventory_movements"("variant_id", "created_at" DESC, "id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_movements_order_item_id_kind_key" ON "inventory_movements"("order_item_id", "kind");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "password_resets" ADD CONSTRAINT "password_resets_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "colors"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "product_variants" ADD CONSTRAINT "product_variants_size_id_fkey" FOREIGN KEY ("size_id") REFERENCES "sizes"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_color_id_fkey" FOREIGN KEY ("color_id") REFERENCES "colors"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "carts" ADD CONSTRAINT "carts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cart_items" ADD CONSTRAINT "cart_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "cart_merges" ADD CONSTRAINT "cart_merges_cart_id_fkey" FOREIGN KEY ("cart_id") REFERENCES "carts"("id") ON DELETE CASCADE ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "orders" ADD CONSTRAINT "orders_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "order_status_history" ADD CONSTRAINT "order_status_history_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "inventories" ADD CONSTRAINT "inventories_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "inventories"("variant_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_order_item_id_variant_id_fkey" FOREIGN KEY ("order_item_id", "variant_id") REFERENCES "order_items"("id", "variant_id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "inventory_movements" ADD CONSTRAINT "inventory_movements_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- Ràng buộc bổ sung của PostgreSQL theo thiết kế 0.4
ALTER TABLE "users"
  ADD CONSTRAINT users_email CHECK (email = lower(btrim(email))),
  ADD CONSTRAINT users_nonblank CHECK (
    btrim("email") <> '' AND
    btrim("password_hash") <> '' AND
    btrim("full_name") <> '' AND
    btrim("phone") <> ''
  );

ALTER TABLE "sessions"
  ADD CONSTRAINT sessions_expires_at CHECK (expires_at > created_at),
  ADD CONSTRAINT sessions_revoked_at CHECK (revoked_at >= created_at),
  ADD CONSTRAINT sessions_nonblank CHECK (
    btrim("token_hash") <> ''
  );

ALTER TABLE "password_resets"
  ADD CONSTRAINT password_resets_expires_at CHECK (expires_at > created_at),
  ADD CONSTRAINT password_resets_used_at CHECK (used_at >= created_at AND used_at < expires_at),
  ADD CONSTRAINT password_resets_nonblank CHECK (
    btrim("token_hash") <> ''
  );

ALTER TABLE "categories"
  ADD CONSTRAINT categories_slug CHECK (slug = lower(btrim(slug))),
  ADD CONSTRAINT categories_nonblank CHECK (
    btrim("name") <> '' AND
    btrim("slug") <> ''
  );

ALTER TABLE "products"
  ADD CONSTRAINT products_slug CHECK (slug = lower(btrim(slug))),
  ADD CONSTRAINT products_price_vnd CHECK (price_vnd > 0),
  ADD CONSTRAINT products_size_guide CHECK (jsonb_typeof(size_guide) = 'object'),
  ADD CONSTRAINT products_status CHECK (status <> 'ACTIVE' OR size_guide IS NOT NULL),
  ADD CONSTRAINT products_nonblank CHECK (
    btrim("name") <> '' AND
    btrim("slug") <> '' AND
    btrim("description") <> '' AND
    btrim("material") <> ''
  );

ALTER TABLE "colors"
  ADD CONSTRAINT colors_hex CHECK (hex ~ '^#[0-9A-Fa-f]{6}$'),
  ADD CONSTRAINT colors_sort_order CHECK (sort_order >= 0),
  ADD CONSTRAINT colors_code CHECK (code = upper(btrim(code))),
  ADD CONSTRAINT colors_nonblank CHECK (
    btrim("code") <> '' AND
    btrim("name") <> '' AND
    btrim("hex") <> ''
  );

ALTER TABLE "sizes"
  ADD CONSTRAINT sizes_sort_order CHECK (sort_order >= 0),
  ADD CONSTRAINT sizes_code CHECK (code = upper(btrim(code))),
  ADD CONSTRAINT sizes_nonblank CHECK (
    btrim("code") <> '' AND
    btrim("name") <> ''
  );

ALTER TABLE "product_variants"
  ADD CONSTRAINT product_variants_sku CHECK (sku = upper(btrim(sku))),
  ADD CONSTRAINT product_variants_nonblank CHECK (
    btrim("sku") <> ''
  );

ALTER TABLE "product_images"
  ADD CONSTRAINT product_images_sort_order CHECK (sort_order >= 0),
  ADD CONSTRAINT product_images_url CHECK (url LIKE 'https://_%'),
  ADD CONSTRAINT product_images_nonblank CHECK (
    btrim("asset_key") <> '' AND
    btrim("url") <> '' AND
    btrim("alt_text") <> ''
  );

ALTER TABLE "carts"
  ADD CONSTRAINT carts_version CHECK (version >= 0);

ALTER TABLE "cart_items"
  ADD CONSTRAINT cart_items_quantity CHECK (quantity > 0),
  ADD CONSTRAINT cart_items_seen_price_vnd CHECK (seen_price_vnd > 0);

ALTER TABLE "cart_merges"
  ADD CONSTRAINT cart_merges_nonblank CHECK (
    btrim("merge_key") <> '' AND
    btrim("request_hash") <> ''
  );

ALTER TABLE "orders"
  ADD CONSTRAINT orders_subtotal_vnd CHECK (subtotal_vnd > 0),
  ADD CONSTRAINT orders_shipping_fee_vnd CHECK (shipping_fee_vnd >= 0),
  ADD CONSTRAINT orders_total_vnd CHECK (total_vnd = subtotal_vnd + shipping_fee_vnd),
  ADD CONSTRAINT orders_nonblank CHECK (
    btrim("code") <> '' AND
    btrim("request_key") <> '' AND
    btrim("request_hash") <> '' AND
    btrim("recipient_name") <> '' AND
    btrim("phone") <> '' AND
    btrim("shipping_address") <> '' AND
    btrim("note") <> ''
  );

ALTER TABLE "order_items"
  ADD CONSTRAINT order_items_unit_price_vnd CHECK (unit_price_vnd > 0),
  ADD CONSTRAINT order_items_quantity CHECK (quantity > 0),
  ADD CONSTRAINT order_items_restocked_qty CHECK (restocked_qty BETWEEN 0 AND quantity),
  ADD CONSTRAINT order_items_nonblank CHECK (
    btrim("sku") <> '' AND
    btrim("name") <> '' AND
    btrim("color") <> '' AND
    btrim("size") <> '' AND
    btrim("return_note") <> ''
  );

ALTER TABLE "order_status_history"
  ADD CONSTRAINT order_status_history_step_no CHECK (step_no > 0),
  ADD CONSTRAINT order_status_history_nonblank CHECK (
    btrim("reason") <> ''
  );

ALTER TABLE "inventories"
  ADD CONSTRAINT inventories_available_qty CHECK (available_qty >= 0);

ALTER TABLE "inventory_movements"
  ADD CONSTRAINT inventory_movements_delta CHECK (delta <> 0),
  ADD CONSTRAINT inventory_movements_nonblank CHECK (
    btrim("reason") <> ''
  );

ALTER TABLE orders ADD CONSTRAINT orders_cod CHECK (
  (status = 'DELIVERED' AND payment_status = 'PAID'
   AND paid_at IS NOT NULL AND paid_at >= created_at)
  OR
  (status <> 'DELIVERED' AND payment_status = 'UNPAID' AND paid_at IS NULL)
);

ALTER TABLE order_status_history ADD CONSTRAINT history_transition CHECK (
  (step_no = 1 AND from_status IS NULL AND to_status = 'PENDING')
  OR (step_no > 1 AND from_status IS NOT NULL AND (
    (from_status = 'PENDING' AND to_status IN ('CONFIRMED', 'CANCELLED'))
    OR (from_status = 'CONFIRMED' AND to_status IN ('SHIPPING', 'CANCELLED'))
    OR (from_status = 'SHIPPING' AND to_status IN ('DELIVERED', 'RETURNING'))
    OR (from_status = 'RETURNING' AND to_status = 'RETURNED')
  ))
);
ALTER TABLE order_status_history ADD CONSTRAINT history_reason CHECK (to_status NOT IN ('CANCELLED','RETURNING','RETURNED') OR reason IS NOT NULL);

ALTER TABLE inventory_movements ADD CONSTRAINT movements_source_sign CHECK (
  (kind IN ('RECEIPT','ADJUSTMENT') AND order_item_id IS NULL
    AND reason IS NOT NULL AND (kind = 'ADJUSTMENT' OR delta > 0))
  OR (order_item_id IS NOT NULL AND (
    (kind = 'SALE' AND delta < 0)
    OR (kind IN ('CANCEL','RETURN') AND delta > 0)
  ))
);

CREATE INDEX orders_paid_at_idx ON orders (paid_at) WHERE payment_status = 'PAID';
CREATE UNIQUE INDEX inventory_movements_restock_once
  ON inventory_movements (order_item_id) WHERE kind IN ('CANCEL','RETURN');

-- SKU đã cấp phải luôn xác định cùng một tổ hợp sản phẩm, màu và cỡ.
CREATE FUNCTION reject_identity_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Không được thay đổi dữ liệu lịch sử của bảng %', TG_TABLE_NAME
    USING ERRCODE = '23514';
END
$$;

CREATE TRIGGER immutable_sku BEFORE UPDATE ON product_variants
FOR EACH ROW WHEN ((OLD.product_id, OLD.color_id, OLD.size_id, OLD.sku)
  IS DISTINCT FROM (NEW.product_id, NEW.color_id, NEW.size_id, NEW.sku))
EXECUTE FUNCTION reject_identity_change();

CREATE TRIGGER immutable_order_item BEFORE UPDATE ON order_items
FOR EACH ROW WHEN ((OLD.id, OLD.order_id, OLD.variant_id, OLD.sku, OLD.name, OLD.color, OLD.size, OLD.quantity, OLD.unit_price_vnd, OLD.created_at)
  IS DISTINCT FROM (NEW.id, NEW.order_id, NEW.variant_id, NEW.sku, NEW.name, NEW.color, NEW.size, NEW.quantity, NEW.unit_price_vnd, NEW.created_at))
EXECUTE FUNCTION reject_identity_change();

CREATE TRIGGER append_only_inventory BEFORE UPDATE OR DELETE ON inventory_movements
FOR EACH ROW EXECUTE FUNCTION reject_identity_change();

CREATE TRIGGER append_only_history BEFORE UPDATE OR DELETE ON order_status_history
FOR EACH ROW EXECUTE FUNCTION reject_identity_change();

COMMIT;
