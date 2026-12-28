# Quy trình xây dựng website bán quần áo

**Mục tiêu bản đầu** là để quản trị viên đăng một mẫu áo, khách mua đúng màu và kích cỡ, cửa hàng giao hàng, thu tiền và đối chiếu được từng thay đổi trong kho. Dùng [thiết kế tham khảo trên Stitch](https://stitch.google.com/projects/384160729175727375) làm tham khảo. Đánh giá giao diện bằng khả năng hoàn thành các thao tác này trên điện thoại và máy tính.

Hiện [ứng dụng Next.js](../../package.json) đã có luồng đăng nhập, quản trị sản phẩm, nhập kho, tìm kiếm và giỏ hàng theo D18. Các chức năng bán hàng P0 còn cần triển khai và nghiệm thu.

## Thứ tự và kết quả cần thấy

| Mốc | Việc chính | Kết quả để chuyển bước |
|---|---|---|
| 0 | Duyệt phạm vi và thử giao diện YOLO | Đi được từ trang chủ tới xác nhận đơn bằng dữ liệu mẫu |
| 1 | Dựng ứng dụng, cơ sở dữ liệu và API | Next.js hiển thị áo mẫu đọc từ PostgreSQL qua NestJS |
| 2 | Tài khoản, quản trị sản phẩm và kho | Quản trị viên tự đăng và nhập kho một mẫu áo nhiều biến thể |
| 3 | Cửa hàng và giỏ | Khách lọc, chọn đúng biến thể và giữ được giỏ sau khi đăng nhập |
| 4 | Đặt hàng và đơn của khách | Đơn, tiền và tồn khớp nhau khi đặt, gửi lại hoặc hủy |
| 5 | Xử lý đơn và báo cáo | Đối chiếu được cả đơn giao thành công và đơn giao thất bại |
| 6 | Nghiệm thu và bàn giao đồ án | Người khác có thể dựng lại bản thử nghiệm và chạy trọn kịch bản |
| 7 | Đưa vào vận hành | Website chạy trên tên miền thật, có giám sát và phương án phục hồi |

Có thể làm bản mẫu giao diện trong lúc chuẩn bị môi trường. Khi triển khai từng tính năng, đi từ quy tắc và dữ liệu → API → màn hình → kiểm thử ngay trên luồng đó. Mốc 6 kiểm tra lại toàn bộ hệ thống.

## Mốc 0 · Chốt phạm vi và thử luồng mua

- [x] Chốt [D01–D10](../README.md). Một cửa hàng, một kho, giá chung theo sản phẩm và tồn theo mã biến thể (SKU). Khách đăng nhập trước khi đặt và trả tiền khi nhận hàng (COD). Nhân viên vận hành đơn, quản trị viên nhập hàng và đối soát kho cùng COD.
- [x] Duyệt [7 lựa chọn dữ liệu D11–D17](../architecture/DATABASE_DESIGN.md) trước khi viết Prisma schema.
- [ ] Với D08, dùng [quy chuẩn YOLO](../design/DESIGN_SYSTEM.md) để dựng bản mẫu có thể bấm qua trang chủ → danh sách → chi tiết → giỏ → đăng nhập → đặt hàng → xác nhận. Thử trước ở 390 px, sau đó ở 360 px và 1440 px. Kiểm tra xem người mua có tìm thấy bảng kích cỡ, nhận ra hàng hết và biết tổng tiền trước khi đặt.
- [ ] Đối chiếu các màn hình Stitch với sơ đồ P0. Ghi rõ phần giữ lại, phần cần sửa và phần cần bổ sung, nhất là khôi phục mật khẩu, lịch sử đơn, nhập kho và nhận hàng hoàn. Thử cả trạng thái đang tải, rỗng, lỗi và mất kết nối.
- [ ] Chuẩn bị ảnh có quyền sử dụng, bảng kích cỡ, giá theo sản phẩm, chính sách giao hàng, đổi trả và liên hệ. Chuẩn bị Cloudinary theo D09 và dữ liệu demo theo D10. Dùng dữ liệu giả trong khi chờ nội dung thật.

Nếu thay đổi quyết định, cập nhật các phần liên quan trong [nghiệp vụ](BUSINESS_RULES.md), [dữ liệu](../architecture/DATABASE_DESIGN.md), [API](../architecture/API_DESIGN.md) và [nghiệm thu](../testing/ACCEPTANCE_TESTS.md) trước khi triển khai phần chịu ảnh hưởng.

## Mốc 1 · Nối giao diện với dữ liệu thật

- [x] Giữ một package gốc theo [D18](../architecture/SYSTEM_ARCHITECTURE.md). Next.js phục vụ giao diện và API, NestJS cung cấp dịch vụ trong cùng tiến trình.
- [x] Tạo [cấu hình mẫu](../../.env.example) và [hướng dẫn tách môi trường](../../README.md). Kiểm thử trên PostgreSQL riêng. Đã kết nối Neon trên nhánh `development`, áp dụng migration và nạp dữ liệu vào database phát triển.
- [x] Tạo schema và migration cho 17 bảng, dữ liệu mẫu có SKU còn hàng, hết hàng và hai sản phẩm khác giá.
- [x] Dựng `GET /api/v1/products` và `GET /api/v1/products/{slug}`, viết [OpenAPI](../../public/openapi.json) và nối vào danh sách, chi tiết, bộ chọn biến thể.
- [x] Dựng lại từ database thử nghiệm trống. Kiểm tra thay đổi giá trên trình duyệt và chạy `pnpm check`. Các bước kiểm thử cơ sở dữ liệu cần `TEST_DATABASE_URL`.

## Mốc 2 · Cho cửa hàng tự nhập hàng

- [x] **F03** — Làm đăng ký, đăng nhập, đăng xuất, hồ sơ, đặt lại mật khẩu qua hộp thư thử nghiệm và quản lý phiên. Cấp tài khoản nhân viên và quản trị viên bằng quy trình riêng. Kiểm tra quyền tại API.
- [x] **F07** — Làm danh mục, tạo và sửa sản phẩm nháp, nhập giá chung, chất liệu, bảng kích cỡ, tải và sắp ảnh theo màu. Chỉ cho công khai khi đủ điều kiện BR01. Thử ẩn và mở bán lại.
- [x] **F08** — Tạo SKU theo màu và kích cỡ, điều chỉnh tồn kèm lý do và xem sổ kho. Thử tạo trùng tổ hợp và trừ quá số có thể bán.

**Nghiệm thu** trên dịch vụ thật còn cần SMTP và Cloudinary. Kiểm tra bằng T01, T15, T17 và phần quyền quản trị của T14. Dùng giao diện quản trị để đưa một mẫu áo mới lên cửa hàng mà không cần sửa dữ liệu trực tiếp.

## Mốc 3 · Cho khách tìm hàng và giữ giỏ

- [x] **F01** — Dựng trang chủ, danh mục, tìm kiếm, sắp xếp và lọc theo BR02. Lưu bộ lọc trong URL. Với mẫu chỉ có trắng M và đen L, lọc trắng L phải cho kết quả rỗng.
- [x] **F02** — Hiển thị giá chung, cập nhật ảnh và tồn theo biến thể. Đổi màu phải bỏ kích cỡ cũ nếu không còn phù hợp. Cho xem bảng kích cỡ và chính sách giao hàng, đổi trả.
- [x] **F04** — Làm giỏ khách trên thiết bị và giỏ tài khoản trên máy chủ. Cho sửa số lượng, xóa và gộp giỏ đúng một lần theo BR03. Báo rõ dòng đổi giá, bị ẩn hoặc vượt tồn. Đưa khách về giỏ sau đăng nhập.

**Nghiệm thu** bằng T02–T04 và T21. Khách chọn đúng hai áo trắng M sau khi gộp giỏ, kho vẫn còn ba chiếc. Đăng xuất không để lộ giỏ tài khoản trên thiết bị.

## Mốc 4 · Tạo đơn và bảo toàn tồn kho

- [ ] **F05 · BR04–BR05** — Nhập người nhận, điện thoại, địa chỉ và ghi chú. Gọi `POST /checkout/quote` để hiển thị tiền từng dòng, phí và tổng COD. Nếu giá hoặc phí thay đổi, cho khách xác nhận lại.
- [ ] **F05** — Khi gọi `POST /orders`, kiểm tra lại giỏ, giá và tồn. Trừ tồn có điều kiện, lưu đơn cùng thông tin lúc mua, ghi sổ kho, lịch sử và cập nhật giỏ trong một giao dịch. Nếu thiếu một mặt hàng, hoàn tác toàn bộ. Khi mất phản hồi, gửi lại cùng mã yêu cầu.
- [ ] **F06 · BR06–BR07** — Mở chi tiết sau khi đặt, hiển thị mã đơn, lịch sử và quyền hủy. Chỉ chủ đơn được xem trong khu vực khách hàng. Khi khách hủy hợp lệ, hoàn kho đúng một lần.

**Nghiệm thu** bằng T05–T10, T14, T20 và T23. Với phí mẫu, hai áo giá 350.000 đ/chiếc cộng 30.000 đ phí giao thành **730.000 đ**. Chạy T06–T08 qua API trên PostgreSQL thử nghiệm riêng. Dùng hai phiên độc lập cho T06 và kiểm tra chỉ một đơn mua được chiếc cuối.

## Mốc 5 · Giao hàng, xử lý hoàn và đối soát

- [ ] **F09 · BR06** — Làm danh sách, tìm mã, lọc ngày và trạng thái, chi tiết đơn và thao tác theo quyền. Kiểm tra chuyển trạng thái tại máy chủ, kể cả khi hai người cùng thao tác.
- [ ] **Nhánh giao thành công** — Xác nhận → đang giao → đã giao và ghi nhận thu COD. Chỉ trừ kho ở thời điểm tạo đơn. Thử hủy trước khi giao theo quyền của từng vai trò.
- [ ] **Nhánh giao thất bại** — Đang giao → đang hoàn → đã nhận lại. Kiểm đếm từng dòng, cộng lại phần bán được và lưu lý do nếu có hàng hỏng.
- [ ] **F10 · BR07** — Hiển thị đơn chờ, SKU hết hàng và tổng COD đã thu theo ngày thu tiền tại Việt Nam. Đối chiếu sổ kho với tồn từng SKU và tiền thu với các đơn đã giao, đã thanh toán.

**Nghiệm thu** bằng T11–T13, T19 và T22. Khi hai áo bị hoàn và một chiếc hỏng, kho chỉ tăng một chiếc, tiền thu giữ nguyên.

## Mốc 6 · Nghiệm thu và bàn giao đồ án

- [ ] Triển khai bản thử nghiệm với dữ liệu giả, ảnh và hộp thư thử nghiệm. Từ môi trường sạch, chạy migration và nạp bộ dữ liệu mẫu theo hướng dẫn.
- [ ] Chạy lại [T01–T25](../testing/ACCEPTANCE_TESTS.md). Ghi phiên bản, môi trường, kết quả và bằng chứng đã bỏ dữ liệu cá nhân. Sửa lỗi và chạy lại các ca bị ảnh hưởng.
- [ ] Với T16 và T18, thử mua bằng bàn phím, kiểm tra cả điện thoại và máy tính, rà tiếng Việt có dấu trên cửa hàng, trang quản trị, thông báo lỗi và email. Kiểm tra thêm ảnh tải chậm, tên dài, liên kết chính sách và nút đặt hàng khi bàn phím điện thoại mở.
- [ ] Bàn giao mã nguồn, cấu hình mẫu, hướng dẫn cài đặt, tài liệu API, hướng dẫn quản trị, kết quả kiểm thử và [kịch bản trình diễn](PRD.md). Nhờ người khác dựng lại và thử mua, giao, hủy, đối chiếu kho.

**Hoàn tất bản đồ án** khi F01–F10 hoạt động theo phạm vi đã duyệt, các ca nghiệm thu đạt và có thể trình diễn lại. Giữ bản demo tách biệt với cửa hàng thật.

## Mốc 7 · Đưa website vào vận hành

- [ ] Chuẩn bị tên miền, HTTPS, nơi chạy ứng dụng Next.js tích hợp NestJS, Neon riêng, kho ảnh và dịch vụ email. Duyệt nội dung chính sách, liên hệ, ảnh, giá, tồn đầu kỳ và phí giao. Kiểm tra tiêu đề trang, mô tả, ảnh chia sẻ và sơ đồ trang công khai.
- [ ] Thử sao lưu và phục hồi trên môi trường riêng. Ghi cách quay lại phiên bản ứng dụng tương thích với dữ liệu sau migration. Thiết lập theo dõi lỗi API, lỗi đặt hàng, tải ảnh và gửi email, tránh ghi thông tin người nhận vào nhật ký.
- [ ] Áp dụng migration đã thử, tạo tài khoản quản trị riêng và nhập danh mục thật. Không chạy bộ dữ liệu demo trên database vận hành. Kiểm tra trang công khai, đăng nhập, tìm hàng, giỏ và báo giá trước khi mở nhận đơn.
- [ ] Theo dõi đơn thực tế đầu tiên từ lúc đặt đến khi kết thúc, đối chiếu sổ kho và COD. Nếu phát hiện sai giá, trùng đơn hoặc lệch kho, tạm dừng nhận đơn, lưu bằng chứng và đối soát trước khi mở lại.

**Sau P0**, chọn từng mục [P1](FEATURES.md) theo nhu cầu thực tế. Ví dụ, nếu thêm thanh toán trực tuyến, cần thiết kế giao dịch, đối soát và ca kiểm thử riêng trước khi đưa lựa chọn này vào bước đặt hàng.
