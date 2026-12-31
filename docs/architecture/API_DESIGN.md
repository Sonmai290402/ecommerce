# Hợp đồng REST API

Đường dẫn gốc `/api/v1`. [OpenAPI](../../public/openapi.json) liệt kê các đường dẫn đã triển khai đến hết mốc 4. Chuyển trạng thái giao hàng và báo cáo thuộc mốc sau. Tên trường JSON dùng camelCase, ID dạng chuỗi, thời gian ISO 8601. Để tránh lỗi chuyển đổi BigInt, số tiền trong JSON là chuỗi chữ số VND, ví dụ `"350000"`. Danh sách trả `items`, `page`, `pageSize` và `total`.

## Nhóm endpoint theo quyền

Khi chạy `pnpm dev` thiếu `DATABASE_URL` và môi trường không phải vận hành, hai API đọc sản phẩm trả dữ liệu mẫu kèm tiêu đề `X-Catalog-Source: preview`. Khi có URL, kết quả luôn phụ thuộc vào PostgreSQL, kể cả khi danh sách trống hoặc truy vấn lỗi.

| Quyền | Phương thức và đường dẫn | Mục đích |
|---|---|---|
| Công khai · đã có | `GET /products`, `GET /products/{slug}` | Danh sách và chi tiết hàng công khai. `page` từ 1 đến 1.000.000, `pageSize` từ 1 đến 100, mặc định 24. Dữ liệu lỗi trả 400, không tìm thấy trả 404, mất kết nối trả 503 |
| Công khai | `GET /main-categories`, `GET /subcategories` (tương thích `/categories`) | Danh mục đang hiển thị. `GET /products` hỗ trợ lọc theo q, parent (NAM hoặc NỮ), category và collection (slug), color, size, minPrice, maxPrice, inStock và sort |
| Công khai | `POST /auth/register`, `POST /auth/login` | Tạo tài khoản khách hoặc đăng nhập |
| Công khai | `POST /auth/forgot-password`, `POST /auth/reset-password` | Yêu cầu và sử dụng mã đặt lại mật khẩu |
| Có phiên | `POST /auth/refresh`, `POST /auth/logout` | Làm mới hoặc thu hồi phiên |
| Có tài khoản | `GET /me`, `PATCH /me` | Xem và sửa họ tên, điện thoại của mình |
| Công khai | `GET /catalog-options` | Danh mục, màu và cỡ để lọc, phí giao cố định |
| Theo phiên | `GET /cart/state` | Phân biệt khách vãng lai, tài khoản khách và nội bộ |
| Công khai | `POST /cart/preview` | Kiểm tra các dòng giỏ thiết bị theo giá và tồn hiện tại, không ghi giỏ |
| Khách mua | `GET /cart`, `POST /cart/merge` | Đọc giỏ, gộp giỏ thiết bị theo mã gộp |
| Khách mua | `PUT /cart/items/{variantId}`, `DELETE /cart/items/{variantId}` | Đặt số lượng tuyệt đối hoặc xóa SKU |
| Khách mua | `POST /checkout/quote`, `POST /orders` | Báo giá giỏ hiện tại, xác nhận đặt hàng |
| Khách mua | `GET /orders`, `GET /orders/{code}`, `POST /orders/{code}/cancel` | Lịch sử, chi tiết và hủy đơn của mình |
| Quản trị | `GET /admin/categories`, `POST /admin/categories`, `PATCH /admin/categories/{id}`, `DELETE /admin/categories/{id}` | Tạo bằng `multipart/form-data` gồm `name`, `parent` (NAM hoặc NỮ) và một `file` ảnh JPEG, PNG hoặc WebP tối đa 5 MB. PATCH gửi cùng định dạng để thay ảnh, bỏ qua `file` để giữ ảnh cũ. PATCH JSON vẫn hỗ trợ đổi tên, danh mục chính hoặc `isActive`. API công khai trả `imageUrl` |
| Quản trị | `GET /admin/main-categories`, `GET /admin/subcategories`, `POST /admin/subcategories`, `PATCH /admin/subcategories/{id}`, `DELETE /admin/subcategories/{id}` | Hai danh mục chính chỉ đọc. `/admin/subcategories` tương thích với `/admin/categories`, cùng yêu cầu ảnh theo D24. Xóa trả 200 kèm id, 409 nếu còn sản phẩm, 404 nếu không tồn tại |
| Quản trị | `GET /admin/collections`, `POST /admin/collections`, `PATCH /admin/collections/{id}` | Tên name, cờ isActive. Chỉ ADMIN được thay đổi |
| Quản trị | `GET /admin/products`, `GET /admin/products/{id}`, `POST /admin/products`, `PATCH /admin/products/{id}` | Xem cả bản nháp, tạo và chỉnh sản phẩm. Danh sách nhận `q` theo tên hoặc SKU, `parent` theo NAM hoặc NỮ, `category` theo UUID, `status`, `page` và `pageSize` |
| Quản trị | `POST /admin/products/save` | Gửi `multipart/form-data` với trường `product` chứa JSON thông tin sản phẩm, trạng thái, toàn bộ `variants` và `images` theo thứ tự. Ảnh cũ giữ `id`, ảnh mới gửi tệp `file-{i}` theo vị trí từ 0, tối đa 5 MB mỗi ảnh và 25 MB ảnh mới. Bắt buộc gửi `parent` (NAM hoặc NỮ) và `categoryId` của danh mục thuộc danh mục chính này. Gửi mảng UUID `collectionIds` không trùng, `[]` bỏ mọi liên kết, bỏ qua trường này giữ liên kết cũ. Mỗi màu có tối đa 6 ảnh, mỗi màu đang bán cần ít nhất một ảnh. Lưu sản phẩm, thêm ảnh riêng hoặc chuyển ảnh sang màu khác vượt giới hạn đều trả 400. Khi sửa, gửi `id` và `revision` bằng `updatedAt` dạng ISO. Trả 200 với `id`, 409 nếu phiên bản đã thay đổi. Ghi dữ liệu trong một giao dịch, giữ nguyên mã SKU và ghi sổ cùng các thay đổi tồn kho |
| Quản trị | `POST /admin/products/{id}/images`, `PATCH /admin/images/{id}` | Thêm ảnh, đổi màu liên kết, thứ tự và mô tả |
| Quản trị | `GET /admin/options`, `POST /admin/colors` | Đọc danh mục, màu và cỡ dùng chung, tạo màu với tên, mã và `hex` dạng #RRGGBB. Cỡ cố định S, M, L, XL, XXL |
| Quản trị | `POST /admin/products/{id}/variants`, `PATCH /admin/variants/{id}` | Tạo SKU hoặc bật và ngừng bán, giữ nguyên mã và tổ hợp |
| Quản trị | `GET /admin/inventory`, `POST /admin/inventory/adjustments`, `GET /admin/inventory/movements` | Điều chỉnh tồn có lý do, tra lịch sử theo SKU |
| Nhân viên hoặc quản trị | `GET /admin/orders`, `GET /admin/orders/{code}`, `POST /admin/orders/{code}/transitions` | Lọc đơn, xem chi tiết, chuyển trạng thái theo BR06. Chỉ quản trị viên được hủy qua API này |
| Quản trị | `GET /admin/reports/overview` | Đơn chờ xử lý, SKU hết hàng và tiền thu theo khoảng ngày |

## Yêu cầu ghi ở mốc 2

- Gửi JSON và `Origin` trùng nguồn của ứng dụng. Máy khách không gửi `Origin` cần thêm `X-YOLO-Request: 1`. Ảnh dùng `multipart/form-data` với `file` dạng JPEG, PNG hoặc WebP tối đa 5 MB, `altText`, `colorId` bắt buộc thuộc một biến thể của sản phẩm, dùng chung cho mọi cỡ cùng màu và `sortOrder` mặc định 0.
- Đăng ký dùng `email`, `password` từ 10–128 ký tự, `fullName` và `phone` tùy chọn. Đăng nhập trả hồ sơ và cookie HttpOnly `yolo_session` có hạn 7 ngày. Làm mới thay mã, đăng xuất thu hồi phiên. Đặt lại mật khẩu nhận `token` từ phần sau dấu # trong thư và `password`. Thành công thu hồi mọi phiên và mã đặt lại đang hiệu lực. Giới hạn tần suất theo email trong từng tiến trình, trả 429 khi vượt ngưỡng.
- D21 · API tạo và sửa sản phẩm, danh mục, bộ sưu tập không nhận `slug` từ máy khách. Khi tạo, máy chủ sinh giá trị duy nhất từ tên. Các API đọc vẫn trả `slug` để tạo liên kết và lọc.
- Tạo sản phẩm nháp với `categoryId`, `name`, `priceVnd`. Theo D22, `sizeGuide` là tùy chọn để tương thích dữ liệu cũ. Biểu mẫu không gửi trường này và giữ nguyên số đo đã lưu. Mở bán qua `PATCH` với `{"status":"ACTIVE"}`, tạm ngừng bán với `{"status":"HIDDEN"}`.
- D25 · Trong `POST /admin/products/save`, biến thể mới có thể gửi `"stock":{"quantity":7}`, mặc định 0. Khi điều chỉnh, gửi `"stock":{"quantity":4,"revision":"2026-12-30T08:00:00.000Z"}` với phiên bản lấy từ `inventory.updatedAt` của biến thể và trường `stockReason` ở cấp sản phẩm (1–500 ký tự). `quantity` là số lượng sau khi lưu, từ 0 đến 2.147.483.647. Bỏ qua `stock` nếu không sửa tồn. Phiên bản kho không khớp trả 409 và hoàn tác toàn bộ.
- Tạo biến thể dùng `colorId`, `sizeId` và `isActive` (bắt buộc khi lưu cả sản phẩm, tùy chọn khi thêm riêng). Cả hai API tự cấp SKU và trả 400 nếu gửi `sku`. API sản phẩm và giỏ hàng của khách chỉ dùng ID biến thể để nhận diện, không trả SKU. Nhập kho gửi `variantId`, `kind` bằng `RECEIPT`, `delta` nguyên dương và `reason`. Điều chỉnh dùng `ADJUSTMENT`, cho phép số âm. Trả 409 nếu thay đổi vượt giới hạn tồn. Tra số dư theo một phần mã và tra sổ bằng mã chính xác qua tham số `sku`.

## Tìm kiếm và giỏ hàng ở mốc 3

- `GET /products?q=ao+thun&category=ao-thun&color=WHT&size=M&minPrice=0&maxPrice=400000&inStock=true&sort=price_asc`. Tìm tên không phân biệt hoa thường và dấu tiếng Việt. Danh mục dùng slug, màu và cỡ dùng mã. Khoảng giá bao gồm hai đầu. `sort` nhận `newest`, `price_asc`, `price_desc`. Phải có một SKU đang bán khớp tất cả điều kiện biến thể. Trả 400 nếu khoảng giá sai.
- `POST /cart/preview` nhận `items` gồm tối đa 100 dòng, mỗi dòng có `variantId`, `quantity` nguyên dương và `seenPriceVnd` là chuỗi số. Giá đã thấy chỉ phục vụ cảnh báo. Máy chủ dùng giá sản phẩm cho tổng tiền.
- `POST /cart/merge` thêm `mergeKey` vào cùng cấu trúc. Khóa giỏ theo tài khoản trong giao dịch. Cùng mã và nội dung trả giỏ hiện tại, khác nội dung trả 409. Không giữ hay trừ kho. Giữ cả dòng vượt tồn để khách sửa.
- `PUT /cart/items/{variantId}` nhận `quantity` tuyệt đối và tùy chọn `seenPriceVnd`. Gửi giá hiện hành để xác nhận giá mới. Xóa qua `DELETE`. Giao diện gửi `X-Cart-Version` khi sửa hoặc xóa và `X-Cart-Owner` khi ghi giỏ để phát hiện đổi phiên hoặc thay đổi ở tab khác. Danh tính luôn lấy từ phiên.
- Phản hồi giỏ có `items`, `version`, `subtotalVnd`, `shippingVnd`, `totalVnd`, `ready`. Kiểm tra từng dòng qua `active`, `priceChanged`, `overStock`. Giá cũ, mới và tổng dòng lần lượt là `seenPriceVnd`, `priceVnd` và `lineTotalVnd`. Mốc 4 xác minh lại toàn bộ khi đặt đơn.

## Quyền và giá sản phẩm

- Mỗi tài khoản có một vai trò. Đăng ký công khai chỉ tạo CUSTOMER. Từ chối yêu cầu tự cấp STAFF hoặc ADMIN. Khách vãng lai xem hàng và chỉ lưu giỏ trong trình duyệt trên thiết bị. Đặt hàng yêu cầu phiên khách hàng.
- Trong nhóm `/admin`, STAFF hiện chỉ đọc danh sách đơn. Chi tiết và chuyển trạng thái đơn triển khai ở mốc 5. Kiểm tra BR06 và BR08 tại API. Trả 403 khi nhân viên yêu cầu hủy hoặc gọi chức năng dành riêng cho quản trị viên.
- Giá `priceVnd` thuộc sản phẩm, ví dụ `"350000"`. Lọc và sắp xếp theo giá này. Từ chối trường giá trong yêu cầu tạo hay sửa biến thể với HTTP 400. Mỗi dòng báo giá lấy `unitPriceVnd` từ sản phẩm hiện tại. Đơn đã tạo dùng giá lưu tại lúc mua.
- API ảnh tải tệp lên Cloudinary, lưu mã ảnh, URL, thứ tự, mô tả và màu liên quan trong Neon.

## Quyết định dữ liệu [D12–D17](../README.md)

- Sản phẩm có một `categoryId` và không cần bảng số đo riêng. Các SKU tham chiếu màu và kích cỡ dùng chung. Mỗi SKU có số dư và lịch sử kho riêng.
- Khi đặt đơn, chỉ nhận phương thức COD và một `shippingAddress` dạng văn bản. Máy chủ lấy phí từ cấu hình, lưu người nhận, địa chỉ, phí và thông tin từng mặt hàng tại thời điểm mua.
- Chuyển sang đã giao ghi nhận đủ tiền một lần. Khi nhận hàng hoàn, gửi đủ các dòng đơn trong một yêu cầu, mỗi dòng đúng một lần kèm số nhập lại. Nếu thiếu hoặc trùng dòng, từ chối toàn bộ. Gửi lại sau khi thành công không làm tăng tồn hoặc tiền thu.
- Với dữ liệu đã phát sinh giao dịch, ngừng bán hoặc khóa tài khoản và giữ lịch sử liên quan.

## Ví dụ đặt hai áo trắng M

`POST /checkout/quote` đọc giỏ người mua và trả bản báo giá. `quoteId` là mã băm của ID tài khoản, phiên bản giỏ, danh sách SKU theo thứ tự cố định, số lượng, giá và phí giao. Khi đặt, backend đọc lại dữ liệu, tính lại mã và so sánh. Với cách này không cần lưu bảng báo giá. Mã trong ví dụ được rút gọn cho dễ đọc.

```json
{
  "quoteId": "quote_demo_01",
  "items": [{ "sku": "AT001-WHT-M", "quantity": 2, "unitPriceVnd": "350000" }],
  "subtotalVnd": "700000",
  "shippingFeeVnd": "30000",
  "totalVnd": "730000"
}
```

Khách gửi `POST /orders` với header `Idempotency-Key` riêng cho lần xác nhận. Khi thử lại do mất mạng, giữ cùng khóa và nội dung.

```json
{
  "quoteId": "quote_demo_01",
  "recipientName": "Khách mẫu",
  "phone": "0900000000",
  "shippingAddress": "Địa chỉ giả lập dùng trong kiểm thử",
  "paymentMethod": "COD"
}
```

Trả `201` khi tạo mới, `200` khi trả lại đơn đã tạo cho cùng yêu cầu. Ví dụ phản hồi cho đơn đầu tiên

```json
{
  "code": "YL-20261225-17211E8AAA",
  "status": "PENDING",
  "paymentStatus": "UNPAID",
  "totalVnd": "730000"
}
```

Tên người nhận tối đa 100 ký tự. Địa chỉ bắt buộc và ghi chú tùy chọn `note` tối đa 500 ký tự mỗi trường. Điện thoại có 9–15 chữ số, có thể bắt đầu bằng dấu cộng. Khóa yêu cầu có 1–128 ký tự. Không gửi giá, tổng tiền hoặc SKU từ trình duyệt.

- `GET /orders` nhận `page`, `pageSize` và `status` tùy chọn. Trả đơn mới nhất trước, `total` đếm tất cả đơn của khách, `counts` đếm theo từng trạng thái có đơn. Khi lọc, dùng số lượng của trạng thái đó để phân trang.
- `GET /orders/{code}` trả thêm người nhận, địa chỉ, ghi chú, phí, tiền hàng, thời điểm thu và lịch sử gần nhất trước. Các dòng hàng dùng giá và mô tả đã lưu khi đặt.
- `POST /orders/{code}/cancel` không cần nội dung. Chỉ chủ đơn có thể hủy khi chờ xác nhận, trả 200 kèm mã, trạng thái đơn, trạng thái thanh toán và tổng tiền. Đơn của người khác trả 404 ở cả hai API.

## Xử lý lỗi

| HTTP | Mã lỗi ví dụ | Giao diện xử lý |
|---|---|---|
| 400 | INVALID_QUANTITY | Chỉ ra dòng có số lượng không hợp lệ |
| 401 | AUTH_REQUIRED | Đăng nhập rồi quay lại giỏ |
| 403 | FORBIDDEN | Chặn thao tác quản trị trái quyền |
| 404 | ORDER_NOT_FOUND | Thông báo không tìm thấy, kể cả khi đơn thuộc khách khác |
| 409 | OUT_OF_STOCK, QUOTE_CHANGED | Giữ giỏ, hiển thị chênh lệch và yêu cầu xác nhận lại |
| 409 | KEY_REUSED, INVALID_TRANSITION | Báo yêu cầu không hợp lệ, tải lại trạng thái mới nhất |

Lỗi trả `code`, `message` và `details` nếu cần chỉ rõ SKU. API lấy danh tính từ phiên. Không nhận quyền truy cập, tổng tiền hay trạng thái thanh toán do khách tự khai. Khi đổi Route Handlers, cập nhật OpenAPI và tài liệu này cùng lúc.
