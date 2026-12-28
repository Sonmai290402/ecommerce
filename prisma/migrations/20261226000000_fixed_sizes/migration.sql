-- Giữ nguyên UUID của cỡ đã có và mọi liên kết đến SKU cũ.
INSERT INTO "sizes" ("id","code","name","sort_order")
VALUES (gen_random_uuid(),'S','S',0),
       (gen_random_uuid(),'M','M',1),
       (gen_random_uuid(),'L','L',2),
       (gen_random_uuid(),'XL','XL',3),
       (gen_random_uuid(),'XXL','XXL',4)
ON CONFLICT ("code") DO UPDATE
SET "name" = EXCLUDED."name", "sort_order" = EXCLUDED."sort_order", "updated_at" = CURRENT_TIMESTAMP;
