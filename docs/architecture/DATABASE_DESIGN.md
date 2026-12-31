# Thiết kế cơ sở dữ liệu cửa hàng quần áo

**Bản 0.4 · Đã duyệt 7 lựa chọn dữ liệu D11–D17**

PostgreSQL trên Neon · 20 bảng · 24 khóa ngoại · 6 kiểu liệt kê

[Mở sơ đồ tương tác](DATABASE_ERD.html) trong trình duyệt và chọn một bảng để tra trường, khóa và các quan hệ. Bản này đặc tả [D01–D17](../README.md), [F01–F10](../product/FEATURES.md), [BR01–BR08](../product/BUSINESS_RULES.md) và [API dự kiến](API_DESIGN.md).

## 1. Các lựa chọn dữ liệu đã duyệt

| Phạm vi | Quyết định | Tác động |
|---|---|---|
| D11 · Tài khoản | Một vai trò trên mỗi tài khoản. Khách vãng lai chỉ lưu giỏ trong trình duyệt trên thiết bị | Không cần bảng phân quyền nhiều vai trò. Nhân viên xử lý đơn theo BR08 |
| D12 · Danh mục | Một sản phẩm thuộc một danh mục. Màu và kích cỡ dùng chung. D22 giữ JSONB cũ nếu có | Nếu cần một mẫu xuất hiện trong nhiều danh mục, thay khóa danh mục bằng bảng nối |
| D13 · Giá và tồn | Giá đặt tại sản phẩm. SKU xác định màu và kích cỡ. Mỗi SKU có một số dư và một sổ biến động | Thay giá một lần cho mọi SKU. Số lượng vẫn độc lập |
| D14 · Phí giao | Cấu hình cố định ở máy chủ, mẫu 30.000 đ. Ghi phí thực tế vào đơn | Đổi phí qua cấu hình. Chưa có màn hình chỉnh phí hay bảng cấu hình |
| D15 · Đơn COD | Lưu một địa chỉ dạng văn bản, thông tin người nhận và bản sao từng mặt hàng. Một lần ghi nhận thu đủ khi giao thành công | Đơn cũ độc lập với hồ sơ và bảng giá. Chưa cần bảng thanh toán hoặc sổ địa chỉ |
| D16 · Hàng hoàn | Một lần kiểm đếm cho toàn đơn, ghi số nhập lại theo từng dòng | Hỗ trợ hàng hỏng một phần. Nếu nhận nhiều đợt cần thêm phiếu nhận và chi tiết phiếu |
| D17 · Lịch sử | Ngừng bán hoặc khóa thay cho xóa dữ liệu đã phát sinh giao dịch | Giữ được nguồn gốc đơn, người thao tác và chứng từ kho |

## 2. Sơ đồ ERD

```mermaid
erDiagram
    users ||--o{ sessions : user_id
    users ||--o{ password_resets : user_id
    main_categories ||--o{ categories : parent
    collections ||--o{ product_collections : collection_id
    products ||--o{ product_collections : product_id
    categories ||--o{ products : category_id
    products ||--o{ product_variants : product_id
    colors ||--o{ product_variants : color_id
    sizes ||--o{ product_variants : size_id
    products ||--o{ product_images : product_id
    colors o|--o{ product_images : color_id
    users ||--o| carts : user_id
    carts ||--o{ cart_items : cart_id
    product_variants ||--o{ cart_items : variant_id
    carts ||--o{ cart_merges : cart_id
    users ||--o{ orders : user_id
    orders ||--|{ order_items : order_id
    product_variants ||--o{ order_items : variant_id
    orders ||--|{ order_status_history : order_id
    users ||--o{ order_status_history : actor_id
    product_variants ||--|| inventories : variant_id
    inventories ||--o{ inventory_movements : variant_id
    order_items o|--o{ inventory_movements : order_item_id
    users ||--o{ inventory_movements : actor_id
```

Đọc từ trái sang phải, ví dụ một khách có tối đa một giỏ và có thể có nhiều đơn. Ký hiệu `||` là đúng một, `o|` là không hoặc một, `o{` là không hoặc nhiều, `|{` là ít nhất một. Sơ đồ mô tả trạng thái hợp lệ sau khi giao dịch hoàn tất. Việc mỗi đơn có ít nhất một dòng hàng và một dòng lịch sử, mỗi SKU có sẵn dòng tồn do dịch vụ bảo đảm.

## 3. Từ điển dữ liệu

- Mỗi dòng mô tả một trường PostgreSQL. PK là khóa chính, FK là khóa ngoại. Cột “Trống” cho biết có cho phép NULL. Dấu — nghĩa là không có mặc định hay khóa riêng. Cột tùy chọn mặc định NULL. Các giá trị mặc định khác được ghi trực tiếp. UUID do máy chủ tạo khi thêm mới, trừ khóa dùng chung của bảng tồn.
- FK ghi rõ bảng đích và hành vi ON DELETE. Tất cả dùng ON UPDATE RESTRICT. CASCADE chỉ dùng cho dữ liệu phụ thuộc tạm thời. Với các liên kết khác, RESTRICT chặn xóa bản ghi đang được tham chiếu.
- Mọi trường text có giá trị phải thỏa `btrim(cột) <> ''`. Theo D23, máy chủ tự cấp `product_variants.sku` khi tạo biến thể và giữ nguyên mã khi sửa. Máy chủ sinh slug duy nhất trong từng bảng khi tạo mới theo D21. Chuẩn hóa slug thành chữ thường, mã SKU, màu và cỡ thành chữ hoa trước khi ghi, kiểm tra dạng chuẩn ở DB. Lưu điện thoại dạng chuỗi. Không lưu mật khẩu hay mã phiên gốc.
- Tiền là số nguyên đồng, qua JSON dùng chuỗi chữ số. Ghi thời điểm bằng timestamptz, hiển thị theo giờ Việt Nam. Dịch vụ gán lại updated_at mỗi khi sửa. Các chỉ mục liệt kê dưới bảng là đề xuất ngoài PK và UNIQUE.

| Kiểu | Giá trị hợp lệ |
|---|---|
| user_role | CUSTOMER, STAFF, ADMIN |
| user_status | ACTIVE, DISABLED |
| product_status | DRAFT, ACTIVE, HIDDEN |
| order_status | PENDING, CONFIRMED, SHIPPING, DELIVERED, CANCELLED, RETURNING, RETURNED |
| payment_status | UNPAID, PAID |
| movement_kind | RECEIPT (nhập), ADJUSTMENT (kiểm kê), SALE (bán), CANCEL (hủy), RETURN (nhận hoàn) |

### 3.1. Tài khoản · `users`

F03 · D02

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `email` | text | Không | UNIQUE | Email đăng nhập, CHECK email = lower(btrim(email)) |
| `password_hash` | text | Không | — | Mật khẩu đã băm |
| `full_name` | text | Không | — | Họ tên hiển thị |
| `phone` | text | Có | — | Điện thoại hồ sơ |
| `role` | user_role | Không | CUSTOMER | Một vai trò mỗi tài khoản |
| `status` | user_status | Không | ACTIVE | Khóa tài khoản bằng DISABLED |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

Đăng ký công khai chỉ cấp CUSTOMER. Khi khóa tài khoản, thu hồi phiên và từ chối yêu cầu mới.

### 3.2. Phiên đăng nhập · `sessions`

F03

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `user_id` | uuid | Không | FK users.id · CASCADE | Chủ phiên |
| `token_hash` | text | Không | UNIQUE | Giá trị băm của mã làm mới |
| `expires_at` | timestamptz | Không | — | CHECK expires_at > created_at |
| `revoked_at` | timestamptz | Có | — | CHECK revoked_at >= created_at khi đã thu hồi |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

Chỉ nhận phiên chưa thu hồi, còn hạn, tài khoản đang hoạt động. Chỉ mục (user_id, expires_at).

### 3.3. Đặt lại mật khẩu · `password_resets`

F03

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `user_id` | uuid | Không | FK users.id · CASCADE | Chủ yêu cầu |
| `token_hash` | text | Không | UNIQUE | Giá trị băm của mã dùng một lần |
| `expires_at` | timestamptz | Không | — | CHECK expires_at > created_at |
| `used_at` | timestamptz | Có | — | CHECK created_at <= used_at AND used_at < expires_at khi đã dùng |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

Đánh dấu đã dùng có điều kiện, đổi mật khẩu và thu hồi phiên trong cùng giao dịch. Chỉ mục (user_id, expires_at).

### D20 · Phân nhóm và bộ sưu tập

- `main_categories.name` là khóa chính văn bản, chỉ nhận NAM và NỮ. Migration tạo sẵn hai dòng. `categories.parent` bắt buộc tham chiếu tên này. Danh mục cũ có từ nữ trong tên hoặc đoạn nu trong slug vào NỮ, còn lại tạm vào NAM.
- `collections` có id UUID khóa chính, name và slug bắt buộc, slug duy nhất, is_active mặc định đúng.
- `product_collections` dùng khóa chính ghép (product_id, collection_id), hai khóa ngoại UUID tới products và collections với RESTRICT. Có chỉ mục ngược (collection_id, product_id).

### 3.4. Danh mục · `categories`

F01, F07

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `name` | text | Không | — | Tên danh mục |
| `slug` | text | Không | UNIQUE | Đường dẫn danh mục |
| `parent` | text | Không | FK main_categories.name | Danh mục chính NAM hoặc NỮ |
| `image_asset_key` | text | Không | — | Mã ảnh, không được rỗng (D24) |
| `image_url` | text | Không | — | Đường dẫn ảnh danh mục, không được rỗng |
| `is_active` | boolean | Không | true | Cho phép hiển thị |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

D24 · Khi chuyển dữ liệu cũ, lấy ảnh đầu của sản phẩm đang bán mới nhất có ảnh, hoặc dùng `/demo/product-preview.webp` nếu chưa có. Những lần chỉnh sửa sản phẩm sau đó không thay đổi ảnh danh mục.

### 3.5. Sản phẩm · `products`

F01, F02, F07 · D04

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `category_id` | uuid | Không | FK categories.id · RESTRICT | Danh mục |
| `name` | text | Không | — | Tên mẫu quần áo |
| `slug` | text | Không | UNIQUE | Đường dẫn chi tiết |
| `description` | text | Có | — | Mô tả |
| `material` | text | Có | — | Chất liệu |
| `size_guide` | jsonb | Có | — | CHECK jsonb_typeof(size_guide) = 'object' khi có |
| `price_vnd` | bigint | Không | — | CHECK price_vnd > 0, giá duy nhất cho mọi SKU |
| `status` | product_status | Không | DRAFT | Không yêu cầu số đo khi mở bán (D22) |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

Chỉ mục (category_id, status, price_vnd, id). Mẫu nháp vẫn cần giá. Khi mở bán, kiểm tra danh mục, ảnh và SKU đang bán theo BR01.

### 3.6. Màu sắc · `colors`

F02, F08

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `code` | text | Không | UNIQUE | Mã chuẩn, ví dụ WHT |
| `name` | text | Không | — | Tên màu tiếng Việt |
| `hex` | text | Có | — | CHECK hex ~ '^#[0-9A-Fa-f]{6}$' khi có |
| `sort_order` | integer | Không | 0 | CHECK sort_order >= 0 |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

### 3.7. Kích cỡ · `sizes`

F02, F08

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `code` | text | Không | UNIQUE | Cố định S, M, L, XL, XXL |
| `name` | text | Không | — | Tên kích cỡ |
| `sort_order` | integer | Không | 0 | CHECK sort_order >= 0 |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

### 3.8. Biến thể · `product_variants`

F02, F08 · BR01

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `product_id` | uuid | Không | FK products.id · RESTRICT | Mẫu gốc |
| `color_id` | uuid | Không | FK colors.id · RESTRICT | Màu bán |
| `size_id` | uuid | Không | FK sizes.id · RESTRICT | Kích cỡ bán |
| `sku` | text | Không | UNIQUE | Mã hàng ổn định, ví dụ AT001-WHT-M |
| `is_active` | boolean | Không | true | Có thể mở bán |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

UNIQUE (product_id, color_id, size_id). Khóa tổ hợp và mã sau khi tạo. Khi cần thay đổi tổ hợp, ngừng bán SKU cũ và thêm SKU mới. Chỉ mục (color_id, size_id, product_id).

### 3.9. Ảnh sản phẩm · `product_images`

F02, F07 · D09

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `product_id` | uuid | Không | FK products.id · RESTRICT | Mẫu sở hữu ảnh |
| `color_id` | uuid | Có | FK colors.id · RESTRICT | Bắt buộc khi lưu ảnh mới. Cho phép null với ảnh cũ chưa phân loại |
| `asset_key` | text | Không | UNIQUE | Mã tài nguyên Cloudinary |
| `url` | text | Không | — | Đường dẫn ảnh HTTPS |
| `alt_text` | text | Không | — | Mô tả ảnh có dấu |
| `sort_order` | integer | Không | 0 | CHECK sort_order >= 0, cùng thứ tự thì xếp theo id |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

Chỉ mục (product_id, color_id, sort_order, id). Kiểm tra màu thuộc một biến thể trên cùng sản phẩm trước khi công khai. Mỗi màu đang bán phải có ảnh riêng dùng chung cho các cỡ của màu đó. D26 giới hạn 6 ảnh theo cặp (product_id, color_id). Dịch vụ kiểm tra khi lưu cả sản phẩm và khóa sản phẩm khi thêm hoặc chuyển ảnh riêng.

### 3.10. Giỏ tài khoản · `carts`

F04 · BR03

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `user_id` | uuid | Không | FK users.id · RESTRICT | Chủ giỏ, UNIQUE |
| `version` | bigint | Không | 0 | CHECK version >= 0, tăng khi nội dung thay đổi |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

UNIQUE (user_id). Giữ nguyên giỏ sau khi mua, chỉ xóa các dòng đã mua để bảo toàn lịch sử gộp.

### 3.11. Dòng giỏ · `cart_items`

F04

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `cart_id` | uuid | Không | FK carts.id · CASCADE | Giỏ chứa dòng |
| `variant_id` | uuid | Không | FK product_variants.id · CASCADE | SKU đã chọn |
| `quantity` | integer | Không | — | CHECK quantity > 0 |
| `seen_price_vnd` | bigint | Không | — | CHECK seen_price_vnd > 0, giá đã thấy để cảnh báo đổi giá |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

UNIQUE (cart_id, variant_id). Không giới hạn số lượng theo tồn tại thời điểm lưu giỏ. Báo vượt tồn trước khi đặt. Giá đã thấy không dùng để tính tiền.

### 3.12. Yêu cầu gộp giỏ · `cart_merges`

F04

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `cart_id` | uuid | Không | FK carts.id · CASCADE | Giỏ nhận |
| `merge_key` | text | Không | — | Mã gộp do thiết bị giữ đến khi thành công |
| `request_hash` | text | Không | — | Dấu băm nội dung chuẩn hóa theo SKU và số lượng |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

UNIQUE (cart_id, merge_key). Cùng mã và cùng nội dung thì trả giỏ hiện tại. Khác nội dung thì từ chối.

### 3.13. Đơn hàng · `orders`

F05, F06, F09, F10

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `code` | text | Không | UNIQUE | Mã tra cứu công khai, ví dụ DH0001 |
| `user_id` | uuid | Không | FK users.id · RESTRICT | Khách đặt hàng |
| `request_key` | text | Không | — | Giá trị Idempotency-Key |
| `request_hash` | text | Không | — | Dấu băm yêu cầu đã chuẩn hóa |
| `recipient_name` | text | Không | — | Tên người nhận tại lúc đặt |
| `phone` | text | Không | — | Số điện thoại giao hàng, giữ số 0 đầu |
| `shipping_address` | text | Không | — | Địa chỉ giao đầy đủ |
| `note` | text | Có | — | Ghi chú của khách |
| `subtotal_vnd` | bigint | Không | — | CHECK subtotal_vnd > 0 |
| `shipping_fee_vnd` | bigint | Không | — | CHECK shipping_fee_vnd >= 0, chép từ cấu hình |
| `total_vnd` | bigint | Không | — | CHECK total_vnd = subtotal_vnd + shipping_fee_vnd |
| `status` | order_status | Không | PENDING | Trạng thái hiện tại |
| `payment_status` | payment_status | Không | UNPAID | Trạng thái thu COD |
| `paid_at` | timestamptz | Có | — | Thời điểm thu để đối soát theo ngày |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

UNIQUE (user_id, request_key). Chỉ mục (user_id, created_at DESC), (status, created_at DESC), (created_at DESC) và (paid_at) với điều kiện payment_status = 'PAID'.

### 3.14. Dòng đơn · `order_items`

F05, F06, F09

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `order_id` | uuid | Không | FK orders.id · RESTRICT | Đơn sở hữu |
| `variant_id` | uuid | Không | FK product_variants.id · RESTRICT | SKU để truy vết và hoàn kho |
| `sku` | text | Không | — | Mã tại lúc đặt |
| `name` | text | Không | — | Tên sản phẩm tại lúc đặt |
| `color` | text | Không | — | Tên màu tại lúc đặt |
| `size` | text | Không | — | Tên kích cỡ tại lúc đặt |
| `unit_price_vnd` | bigint | Không | — | CHECK unit_price_vnd > 0, sao chép giá sản phẩm |
| `quantity` | integer | Không | — | CHECK quantity > 0 |
| `restocked_qty` | integer | Không | 0 | CHECK restocked_qty BETWEEN 0 AND quantity, số nhập lại do hủy hoặc hoàn |
| `return_note` | text | Có | — | Lý do hàng thiếu hoặc hỏng |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

UNIQUE (order_id, variant_id) và UNIQUE (id, variant_id) để làm đích cho khóa ngoại ghép của sổ kho. Sau khi tạo chỉ cho cập nhật restocked_qty và return_note.

### 3.15. Nhật ký trạng thái · `order_status_history`

F06, F09

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `order_id` | uuid | Không | FK orders.id · RESTRICT | Đơn được xử lý |
| `step_no` | integer | Không | — | CHECK step_no > 0, thứ tự trong đơn |
| `from_status` | order_status | Có | — | Trống duy nhất ở bước tạo đơn |
| `to_status` | order_status | Không | — | Trạng thái sau thao tác |
| `actor_id` | uuid | Không | FK users.id · RESTRICT | Người thực hiện |
| `reason` | text | Có | — | Bắt buộc khi hủy, chuyển hoàn hoặc nhận lại |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

UNIQUE (order_id, step_no). Chỉ ghi thêm. Bước đầu bắt đầu từ 1. Lịch sử phải khớp với trạng thái đơn sau mỗi giao dịch.

### 3.16. Tồn có thể bán · `inventories`

F08 · D01

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `variant_id` | uuid | Không | PK · FK product_variants.id · RESTRICT | PK dùng chung với biến thể |
| `available_qty` | integer | Không | 0 | CHECK available_qty >= 0 |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |
| `updated_at` | timestamptz | Không | now() | Lần cập nhật cuối |

Tạo đồng thời với SKU, mỗi SKU đúng một dòng. Chỉ thay đổi số dư cùng giao dịch ghi sổ kho.

### 3.17. Sổ kho · `inventory_movements`

F08, F09 · BR05

| Trường | Kiểu | Trống | Khóa hoặc mặc định | Ý nghĩa và kiểm tra |
|---|---|---|---|---|
| `id` | uuid | Không | PK · UUID mới | Định danh bản ghi |
| `variant_id` | uuid | Không | FK inventories.variant_id · RESTRICT | SKU biến động |
| `order_item_id` | uuid | Có | FK ghép → order_items · RESTRICT | Liên kết dòng đơn khi bán, hủy hoặc nhận hoàn |
| `kind` | movement_kind | Không | — | Loại biến động |
| `delta` | integer | Không | — | CHECK delta <> 0, dương là nhập, âm là xuất |
| `reason` | text | Có | — | Lý do điều chỉnh hoặc diễn giải |
| `actor_id` | uuid | Không | FK users.id · RESTRICT | Người khởi tạo thao tác |
| `created_at` | timestamptz | Không | now() | Thời điểm tạo |

UNIQUE (order_item_id, kind) với NULL mặc định phân biệt, cho phép nhiều dòng thủ công. Chỉ mục (variant_id, created_at DESC, id). Chỉ ghi thêm. Xem khóa ghép và điều kiện dấu ở phần 4.

D22 giữ `products.size_guide` để tương thích dữ liệu cũ. Ví dụ dữ liệu đã lưu trước khi chuyển sang hướng dẫn dùng chung.

```json
{"unit":"cm","basis":"garment","rows":[{"size":"M","chest":100,"length":68},{"size":"L","chest":104,"length":70}]}
```

## 4. Ràng buộc nhiều cột tại PostgreSQL

Các biểu thức dưới đây mô tả ràng buộc dự kiến. Khi triển khai, bổ sung SQL trong migration nếu cần. Áp dụng cùng các CHECK và UNIQUE ở mục 3. Đối chiếu [quy tắc ràng buộc PostgreSQL](https://www.postgresql.org/docs/current/ddl-constraints.html) về NULL, khóa ghép và phạm vi kiểm tra từng hàng.

### 4.1. Đơn và lịch sử

**orders** chỉ được đánh dấu đã thu tiền khi đã giao. Các trạng thái khác bắt buộc chưa thu và không có ngày thu.

```sql
CHECK (
  (status = 'DELIVERED' AND payment_status = 'PAID'
   AND paid_at IS NOT NULL AND paid_at >= created_at)
  OR
  (status <> 'DELIVERED' AND payment_status = 'UNPAID' AND paid_at IS NULL)
)
```

**order_status_history** cho phép đúng các cạnh trong BR06. Hai CHECK bên dưới kiểm tra một hàng. Quan hệ với bước liền trước được kiểm tra trong giao dịch.

```sql
CHECK (
  (step_no = 1 AND from_status IS NULL AND to_status = 'PENDING')
  OR (step_no > 1 AND from_status IS NOT NULL AND (
    (from_status = 'PENDING' AND to_status IN ('CONFIRMED', 'CANCELLED'))
    OR (from_status = 'CONFIRMED' AND to_status IN ('SHIPPING', 'CANCELLED'))
    OR (from_status = 'SHIPPING' AND to_status IN ('DELIVERED', 'RETURNING'))
    OR (from_status = 'RETURNING' AND to_status = 'RETURNED')
  ))
)
CHECK (to_status NOT IN ('CANCELLED','RETURNING','RETURNED') OR reason IS NOT NULL)
```

### 4.2. Sổ kho

**inventory_movements** dùng một FK tới số dư và một FK ghép tới dòng đơn. Với thao tác thủ công, order_item_id rỗng nên FK ghép không yêu cầu dòng đơn. Với nghiệp vụ đơn, cả hai cột đều có giá trị và phải khớp **cùng một dòng**.

```sql
FOREIGN KEY (variant_id) REFERENCES inventories(variant_id)
  ON UPDATE RESTRICT ON DELETE RESTRICT
FOREIGN KEY (order_item_id, variant_id) REFERENCES order_items(id, variant_id)
  MATCH SIMPLE ON UPDATE RESTRICT ON DELETE RESTRICT
CHECK (
  (kind IN ('RECEIPT','ADJUSTMENT') AND order_item_id IS NULL
    AND reason IS NOT NULL AND (kind = 'ADJUSTMENT' OR delta > 0))
  OR (order_item_id IS NOT NULL AND (
    (kind = 'SALE' AND delta < 0)
    OR (kind IN ('CANCEL','RETURN') AND delta > 0)
  ))
)
```

Ngoài UNIQUE theo dòng và loại, đề xuất **chỉ mục duy nhất có điều kiện** trên `inventory_movements(order_item_id)` với `WHERE kind IN ('CANCEL','RETURN')` để chặn vừa hủy vừa nhận hoàn cùng dòng. Dòng hỏng hoàn toàn có số nhập lại bằng 0, ghi lý do và lịch sử nhận lại, không tạo biến động 0.

## 5. Các giao dịch do NestJS điều phối

Áp dụng trên cùng kết nối giao dịch Prisma. Khi một bước thất bại, hoàn tác toàn bộ. Giới hạn quyền của tài khoản chạy ứng dụng trên sổ kho và lịch sử ở mức đọc và thêm mới. Tránh sửa trực tiếp số dư ngoài các luồng sau.

| Luồng | Thứ tự kiểm tra và ghi dữ liệu | Ca liên quan |
|---|---|---|
| Tạo SKU, nhập kho | ADMIN tạo SKU và số dư 0, ghi RECEIPT nếu nhập tồn đầu kỳ. Khi sửa từ biểu mẫu sản phẩm, đối chiếu updated_at và available_qty ngay lúc ghi, lưu ADJUSTMENT cho phần chênh lệch trong cùng giao dịch. Khi nhập hay điều chỉnh, kiểm tra lý do, cập nhật có điều kiện số dư mới không âm và ghi biến động tương ứng. Không sửa trực tiếp lịch sử | T01, T17, T19, T32 |
| Xem và lọc | Xét giá trên sản phẩm. Màu, cỡ và điều kiện tồn phải cùng đúng trên một biến thể đang bán. Mẫu hết kho vẫn có trang chi tiết | T02, T03, T20 |
| Gộp và sửa giỏ | Khóa giỏ trước mọi thay đổi. Kiểm tra mã gộp trước khi cộng số lượng. Ghi mã gộp, dòng giỏ và tăng phiên bản trong một giao dịch. Chỉ xóa giỏ thiết bị khi nhận thành công. Không giữ tồn | T04, T21 |
| Báo giá | Đọc giỏ, giá hiện hành và phí cố định. Mã báo giá gắn người mua, phiên bản giỏ, các SKU theo thứ tự cố định, số lượng, giá và phí. Không cần bảng báo giá | T09, T23 |
| Hủy | Kiểm tra chủ đơn hoặc ADMIN theo BR06. Chuyển trạng thái có điều kiện, ghi lịch sử và lý do. Với mỗi dòng đặt restocked_qty bằng quantity, tăng tồn và ghi CANCEL đúng số lượng | T10, T11, T22 |
| Giao và hoàn | STAFF hoặc ADMIN xử lý. Giao thành công ghi PAID và paid_at cùng lúc. Đang hoàn chưa cộng kho. Khi nhận lại kiểm đủ mọi dòng, yêu cầu ghi chú nếu nhập thiếu, ghi RETURN cho phần bán được | T12, T13, T19 |

### Tạo đơn và tránh trùng · T05–T09

1. Lấy khách từ phiên, khóa dòng giỏ theo tài khoản. Tìm theo (user_id, request_key) trước khi xét giỏ rỗng. So sánh dấu băm của yêu cầu gốc gồm mã báo giá, người nhận, điện thoại, địa chỉ, ghi chú và phương thức. Cùng nội dung trả đơn cũ, khác nội dung báo xung đột.
2. Đọc lại nội dung, trạng thái danh mục, sản phẩm, biến thể và giá trong giao dịch. Khóa các bản ghi liên quan theo thứ tự nhất quán để ngăn thay đổi trong lúc xác nhận. Kiểm tra lại mã báo giá, phí và phiên bản giỏ. Giỏ rỗng hoặc giá thay đổi thì dừng và trả lý do.
3. Tạo đơn cùng ít nhất một dòng. Tính subtotal_vnd bằng tổng unit_price_vnd × quantity của các dòng. Chép giá, thông tin hàng và địa chỉ một lần. Ảnh hiển thị lấy theo màu qua biến thể, không ghi bản sao ảnh vào dòng đơn. Không dùng số tiền do trình duyệt khai.
4. Xử lý SKU theo thứ tự variant_id. Giảm tồn bằng cập nhật có điều kiện **available_qty >= quantity**. Nếu số hàng cập nhật khác một, hoàn tác toàn bộ kể cả các SKU trước đó. Ghi SALE âm theo từng dòng.
5. Ghi lịch sử bước 1 với người mua, xóa dòng đã mua, tăng phiên bản giỏ và xác nhận giao dịch. Các yêu cầu cùng tài khoản chờ khóa giỏ rồi kiểm tra lại đơn theo bước 1. Hai mã khác nhau cùng đặt một giỏ cũng phải qua kiểm tra phiên bản.

### Chuyển trạng thái và đối soát

- Khóa đơn, kiểm tra vai trò và trạng thái hiện tại theo [BR06 và BR08](../product/BUSINESS_RULES.md). Chỉ cập nhật khi trạng thái cũ vẫn khớp. Nếu không khớp, không ghi thêm lịch sử, sổ kho hoặc tiền thu. Ghi bước kế tiếp liên tục, from_status bằng to_status trước đó, to_status mới bằng trạng thái đơn. Ghi người thao tác từ phiên.
- Với mỗi SKU, tổng delta từ lúc khởi tạo phải bằng available_qty. Với mỗi dòng đơn, SALE bằng âm số mua, tổng CANCEL và RETURN bằng restocked_qty. Đơn chưa hủy hoặc chưa nhận hoàn có restocked_qty bằng 0.
- Tổng COD cộng total_vnd gồm cả phí giao của đơn DELIVERED và PAID theo paid_at. Chuyển khoảng ngày Việt Nam thành khoảng UTC đóng đầu, mở cuối. Đếm đơn chờ và SKU hết hàng theo trạng thái hiện tại. Không lưu bảng tổng hợp ở bản đầu.

## 6. Kịch bản đối soát D10

| Thao tác | Trắng M | Đen L | Tổng COD đã thu |
|---|---:|---:|---:|
| ADMIN nhập hai SKU cùng sản phẩm giá 350.000 đ | 3 | 1 | 0 đ |
| Khách đặt hai trắng M, phí giao 30.000 đ | 1 | 1 | 0 đ |
| STAFF xác nhận, giao thành công và thu tiền | 1 | 1 | 730.000 đ |
| Khách đặt chiếc trắng M cuối cùng | 0 | 1 | 730.000 đ |
| Khách hủy đơn thứ hai khi chờ xác nhận, rồi gửi lại yêu cầu hủy | 1 | 1 | 730.000 đ |

ADMIN đối chiếu biến động trắng M bằng **3 − 2 − 1 + 1 = 1**. Thử riêng nhánh giao thất bại từ dữ liệu ban đầu theo T13. Hai áo giao thất bại, một áo hỏng thì tồn cuối bằng hai và COD bằng 0 đ.

## 7. Kiểm tra khi triển khai

Dùng PostgreSQL thử nghiệm riêng và dữ liệu giả. Ngoài [T01–T25](../testing/ACCEPTANCE_TESTS.md), kiểm tra trực tiếp các ràng buộc bằng cách thử ghi trùng tổ hợp SKU, sai khóa ghép, dòng xuất dương, số nhập lại vượt số mua, đơn đã giao thiếu thời điểm thu và xóa SKU đã bán. Mỗi lần ghi sai phải bị từ chối và không để lại dữ liệu dở dang. Kiểm tra thêm hai yêu cầu đồng thời hủy và xác nhận cùng đơn, chỉ một chuyển trạng thái được ghi.

Đã tạo [Prisma schema](../../prisma/schema.prisma), [migration PostgreSQL](../../prisma/migrations/20261225000000_initial/migration.sql) và [dữ liệu mẫu](../../prisma/seed.ts). API Next.js dùng dịch vụ NestJS cùng tiến trình theo D18. Các giao dịch bán hàng ở mục 5 là yêu cầu cho các mốc kế tiếp. Đã áp dụng migration và nạp dữ liệu mẫu vào database phát triển trên nhánh Neon `development`.
