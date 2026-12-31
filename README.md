# YOLO · Website bán quần áo

Một ứng dụng Next.js, một package pnpm ở thư mục gốc. Next.js phục vụ giao diện và API cùng cổng. NestJS khởi tạo trong tiến trình Node.js để cung cấp dịch vụ nghiệp vụ. Prisma truy cập PostgreSQL từ máy chủ.

**Mốc 4** đã có luồng mua hàng COD từ giỏ, đăng nhập, thanh toán đến xem và hủy đơn của khách hàng. Vận hành đơn, giao hàng và đối soát thuộc mốc 5.

## Cài đặt và chạy

Dùng Node.js 24 và pnpm 10.32.1. Chạy tại thư mục gốc.

```sh
pnpm install --frozen-lockfile
pnpm db:generate
pnpm dev
```

Khi chưa đặt `DATABASE_URL`, chạy `pnpm dev` để xem hai áo mẫu ở [trang chủ](http://localhost:3000). Hai API sản phẩm dùng [dữ liệu chung với seed](src/server/sample-products.ts) ở chế độ chỉ đọc. Trang hiển thị “Đang xem dữ liệu mẫu trên máy.” Chế độ này chỉ dành cho phát triển và tự tắt khi có kết nối được cấu hình.

## Chạy với PostgreSQL

**Neon trên máy phát triển** đã kết nối với dự án YOLO. Kiểm tra nhánh và tên database trong cấu hình cục bộ trước khi nạp mẫu. Chạy `pnpm dev` cho các lần mở tiếp theo. Cấu hình dự án nằm trong [neon.ts](neon.ts). Tệp `.neon` và `.env.local` chỉ lưu trên máy.

- Next.js, Prisma CLI và seed ưu tiên biến môi trường của tiến trình, sau đó đến `.env.local` rồi `.env`. Ứng dụng và seed dùng `DATABASE_URL` qua pool. Prisma CLI dùng `DATABASE_URL_UNPOOLED` trực tiếp do Neon cấp, hoặc `DIRECT_URL` nếu không khai báo biến đó.
- Khi liên kết trên máy mới hoặc chạy lại `neon env pull` hay `neon checkout`, kiểm tra nhánh và tên database trước khi chạy migration. CLI có thể chọn lại `neondb`. Chỉ nạp mẫu vào database riêng có đuôi `_dev` hoặc `_test`, ví dụ `yolo_dev`. Chọn cùng cơ sở dữ liệu trên nhánh `development` cho cả hai URL, giữ tham số TLS, đặt `APP_ENV=development`. Không đưa bí mật vào Git hoặc biến `NEXT_PUBLIC_*`.
- Với PostgreSQL cục bộ, dùng [.env.example](.env.example) để tạo `.env` khi không có cấu hình Neon ghi đè. Chỉ chạy các lệnh bên dưới khi khởi tạo database phát triển riêng.

```sh
pnpm db:deploy
pnpm db:seed
pnpm dev
```

Mở [danh sách](http://localhost:3000/products), [chi tiết áo Cotton](http://localhost:3000/products/ao-thun-cotton) và [API sản phẩm](http://localhost:3000/api/v1/products). Nếu đã đặt URL mà kết nối lỗi hoặc thiếu cấu hình khi chạy bản triển khai, API trả 503. Nếu database trống, danh sách cũng trống.

- `db:deploy` áp dụng [migration](prisma/migrations/20261225000000_initial/migration.sql), bao gồm các ràng buộc PostgreSQL ngoài [schema](prisma/schema.prisma). Dùng migration để giữ đầy đủ CHECK, chỉ mục có điều kiện và trigger.
- `db:seed` chạy với `APP_ENV=development` hoặc `test` và tên database kết thúc bằng `_dev` hoặc `_test`. Chỉ dùng dữ liệu giả. Chạy lại giữ nguyên sản phẩm đã tồn tại. Tài khoản quản trị mẫu bị khóa và chỉ dùng để ghi nguồn nhập kho.
- Khi triển khai thật, dùng database và thông tin kết nối riêng, đặt `APP_ENV=production`, áp dụng migration đã kiểm thử, bỏ qua seed. Chạy `pnpm build` rồi `pnpm start`.

## Cửa hàng, giỏ hàng và đơn COD

- Mở [trang chủ](http://localhost:3000). Tìm theo tên có hoặc không dấu, thử [trắng cỡ M](http://localhost:3000/products?color=WHT&size=M&maxPrice=400000) và [trắng cỡ L](http://localhost:3000/products?color=WHT&size=L). Các điều kiện lọc nằm trong URL. Ảnh chiến dịch và ảnh minh họa của ba SKU mẫu do AI tạo, lưu trong [public/demo](public/demo). Dữ liệu ảnh Cloudinary do quản trị viên tải lên vẫn giữ nguyên.
- Chọn màu, kích cỡ và số lượng ở thẻ thêm nhanh hoặc trang chi tiết. Mở [giỏ hàng](http://localhost:3000/cart) để sửa, xóa và xem tổng dự kiến. `SHIPPING_FEE_VND` trên máy chủ mặc định 30000 đồng mỗi đơn. Tạm tính dùng giá hiện hành, không cộng hàng ngừng bán. Giỏ chưa giữ hàng.
- Chọn **Tiến hành đặt hàng**. Sau khi đăng nhập, kiểm tra lại giỏ rồi đi tới [thanh toán](http://localhost:3000/checkout), nhập thông tin giao hàng và chọn **Đặt hàng COD**. Khi tạo đơn thành công, hệ thống trừ tồn và xóa các dòng đã mua. Chưa thu tiền tại bước này.
- Vào [Đơn hàng của tôi](http://localhost:3000/account/orders) để lọc trạng thái, xem chi tiết và hủy đơn chờ xác nhận. Nếu mất kết nối sau khi bấm đặt, dùng **Thử lại** trên cùng biểu mẫu hoặc kiểm tra danh sách đơn.
- Giỏ khách lưu tối đa 100 mã biến thể trên trình duyệt. Khi đăng nhập bằng tài khoản khách hàng, ứng dụng cộng các dòng trùng SKU và chỉ xóa giỏ thiết bị sau khi máy chủ xác nhận. Nếu kết nối lỗi, thử lại ở trang giỏ. Tài khoản nội bộ không dùng giỏ khách. Đăng xuất giữ giỏ tài khoản trên máy chủ.
- Dùng nút **Cập nhật** để kiểm tra lại giá và tồn. Khi có cảnh báo, xác nhận giá mới, giảm số lượng hoặc bỏ mặt hàng ngừng bán. Giỏ trên thiết bị chỉ dùng các mã thuộc database hiện tại.

## Tài khoản và quản trị

- Khách [đăng ký](http://localhost:3000/register), [đăng nhập](http://localhost:3000/login) và [sửa hồ sơ](http://localhost:3000/account). Đăng ký công khai chỉ cấp quyền khách hàng.
- Chạy `pnpm user:create` trong terminal riêng. Kiểm tra tên máy chủ và database hiện ra, chọn **Quản trị viên** hoặc **Nhân viên**, nhập họ tên, email và mật khẩu 10–128 ký tự. Mật khẩu được nhập ẩn. Lệnh chỉ tạo mới, không nâng quyền tài khoản đã đăng ký. Tạo riêng từng người. Không dùng tài khoản seed bị khóa.
- Khi cần khóa tài khoản, dùng `pnpm user:disable`, kiểm tra database, email và tên hiển thị trước khi xác nhận. Thao tác thu hồi phiên và vô hiệu hóa mã đặt lại mật khẩu, giữ nguyên lịch sử đơn và kho.
- Đăng nhập bằng tài khoản quản trị và mở [Quản lý sản phẩm](http://localhost:3000/admin/products). Tìm theo tên hoặc SKU, lọc theo danh mục và trạng thái. Cột tồn kho cộng số dư của các SKU.
- Trong [Thêm sản phẩm](http://localhost:3000/admin/products/new), nhập giá chung bằng đồng, chọn danh mục, chọn màu, tải ảnh riêng theo từng màu rồi chọn cỡ cho mỗi màu để máy chủ tự tạo SKU khi lưu. Không cần nhập mã. Tạo [danh mục](http://localhost:3000/admin/categories), [màu sắc](http://localhost:3000/admin/colors) và [bộ sưu tập](http://localhost:3000/admin/collections) trên các trang riêng. Chọn NAM hoặc NỮ rồi chọn một danh mục thuộc danh mục chính đó. Có thể chọn nhiều bộ sưu tập. Bắt buộc chọn ảnh khi tạo danh mục. Khi sửa, có thể đổi ảnh hoặc giữ nguyên. Chỉ xóa được danh mục chưa có sản phẩm. Chạy `pnpm db:deploy` trước khi triển khai và rà soát lại danh mục chính NAM hoặc NỮ của các danh mục cũ.
- Chọn **Bản nháp** để lưu khi chưa đủ thông tin. Để chuyển sang **Đang bán**, cần danh mục đang hoạt động, ít nhất một SKU đang bán và ảnh riêng cho mỗi màu đang bán. Chọn **Tạm ngừng bán** để ẩn sản phẩm khỏi cửa hàng. Bấm **Lưu sản phẩm** để lưu toàn bộ thay đổi. Mỗi màu có tối đa 6 ảnh, tính cả ảnh chính. Trong từng màu, bấm **Đặt làm ảnh chính** dưới ảnh muốn ưu tiên rồi **Lưu sản phẩm**. Ảnh được đưa lên đầu danh sách của màu đó. Gỡ ảnh khỏi sản phẩm vẫn giữ tệp gốc.
- Tổng quan, kho và đơn hàng hiện chỉ có khung điều hướng. Nhân viên chỉ truy cập được trang đơn hàng. Các API kho và danh mục vẫn hoạt động. Trong **Kích cỡ và tồn kho**, nhập số lượng hiện có theo từng màu và cỡ. Biến thể mới mặc định 0. Khi sửa số lượng đã lưu, nhập lý do chung cho các dòng điều chỉnh, bấm **Lưu sản phẩm**, kiểm tra số lượng cũ và mới rồi xác nhận. Tổng tồn được tính tự động.

### Thư đặt lại mật khẩu và ảnh

Dùng các tên biến trong [.env.example](.env.example). Đặt `APP_URL` đúng địa chỉ gốc của trình duyệt, mặc định phát triển là `http://localhost:3000`. Khi dùng tên miền thật, đặt HTTPS. Cấu hình máy chủ SMTP bằng `SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM` cùng `SMTP_USER`, `SMTP_PASSWORD` nếu cần xác thực. Ảnh dùng `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`. Khởi động lại máy chủ sau khi sửa môi trường.

Trong `pnpm dev` với `APP_ENV=development`, nếu chưa cấu hình dịch vụ tương ứng, mở tệp mới nhất ở `.local/mail/` để lấy liên kết đặt lại mật khẩu dùng một lần trong 15 phút. Ảnh thử lưu ở `.local/uploads/`, chỉ xem được trên máy có tệp. Không đưa thư, ảnh cục bộ hay bí mật vào Git. Cần tải ảnh thật lên Cloudinary khi chuyển sang vận hành. Bản chạy thật yêu cầu SMTP và Cloudinary cho hai tính năng này.

## Kiểm thử

`pnpm check` chạy Prisma validate, tạo client, ESLint, TypeScript, kiểm thử và build. Với máy chưa cấu hình database, kiểm thử tích hợp sẽ được bỏ qua. Để chạy đầy đủ, dùng một database trống riêng như `yolo_test`. Đặt `APP_ENV=test`. Cấu hình `DATABASE_URL`, `DATABASE_URL_UNPOOLED` và `TEST_DATABASE_URL` trong tiến trình kiểm thử cùng trỏ đến database thử, tránh dùng nhầm nhánh phát triển. Chạy `pnpm db:deploy`, `pnpm db:seed` và `pnpm check`. Các lần ghi thử sai ràng buộc nằm trong giao dịch được hoàn tác.

Sau khi build thành công, chạy thêm `pnpm test:phase2` với `APP_ENV=test` và `TEST_DATABASE_URL` trỏ đến PostgreSQL trên `127.0.0.1` có đuôi `_test` đã migrate. Bộ thử tự mở và đóng máy chủ Next.js trên cổng trống, tạo dữ liệu giả riêng mỗi lần chạy, ghi thư và ảnh thử trong `.local/`. Tài khoản, mẫu và sổ kho thử được giữ trong database kiểm thử. Không dùng dữ liệu vận hành.

Với cùng môi trường cục bộ đã nạp mẫu, chạy thêm `pnpm test:phase3` sau build để thử tìm kiếm, giá, tồn và gộp giỏ đồng thời. Mỗi lần chạy tạo tài khoản và giỏ thử riêng. Không cần migration mới ở mốc 3.

Xem [OpenAPI hiện tại](public/openapi.json), [kiến trúc](docs/architecture/SYSTEM_ARCHITECTURE.md) và [kịch bản nghiệm thu sản phẩm](docs/testing/ACCEPTANCE_TESTS.md).

## Tài liệu

- [Mục lục và quyết định sản phẩm](docs/README.md)
- [Lộ trình triển khai](docs/product/ROADMAP.md)
- [Tài liệu gốc của trường](docs/muc-tieu-san-pham.docx)

Chạy `pnpm test:phase4` sau build với cùng database kiểm thử đã seed để kiểm tra đặt và hủy đơn đồng thời, thay đổi giá, phí, quyền truy cập và nội dung các trang đơn hàng. Mốc 4 dùng các bảng đã có.
