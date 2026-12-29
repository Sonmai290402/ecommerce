-- D22: Giữ số đo cũ, cho phép mở bán sản phẩm không có bảng riêng.
ALTER TABLE "products" DROP CONSTRAINT "products_status";
