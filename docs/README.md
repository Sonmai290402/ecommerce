# YOLO · Hồ sơ website bán quần áo

**Bản 0.8 · Đã chốt D01–D26 · Phạm vi hiện tại là nghiệp vụ bán hàng.** Xem [quy trình xây dựng và đưa website vào vận hành](product/ROADMAP.md).

**Next.js** phục vụ giao diện và API. **NestJS** quản lý dịch vụ trong cùng tiến trình. **Prisma ORM** truy cập PostgreSQL. Đã có schema và migration cho 20 bảng, dữ liệu mẫu, xác thực, phân quyền, quản lý danh mục, sản phẩm, biến thể, tồn kho, tìm kiếm, lọc và giỏ hàng. Xem [hướng dẫn chạy](../README.md).

**Ngôn ngữ đã chốt.** Toàn bộ website chỉ dùng tiếng Việt, bao gồm cửa hàng, khu vực tài khoản và trang quản trị. Xem [phạm vi ngôn ngữ](product/PRD.md).

## Quyết định đã chốt trước khi thiết kế database

| Mã | Câu hỏi | Quyết định | Ghi chú |
|---|---|---|---|
| D01 | Bán cho một cửa hàng hay nhiều nhà bán? | Một cửa hàng, một kho, VND | Nhiều kho cần tồn theo địa điểm và quy tắc phân bổ đơn |
| D02 | Ai vận hành cửa hàng? | Khách hàng (CUSTOMER), nhân viên (STAFF) và quản trị viên (ADMIN). Nhân viên vận hành đơn, không quản lý sản phẩm | Thay đổi quyền truy cập và màn hình quản trị |
| D03 | Khách có cần đăng nhập? | Cho xem và thêm vào giỏ tự do, đăng nhập trước khi đặt | Mua không tài khoản cần cơ chế tra cứu đơn và xác minh người mua |
| D04 | Các biến thể có giá riêng không? | Một giá chung cho mọi màu và kích cỡ của sản phẩm. Mỗi tổ hợp có SKU và tồn riêng | Quyết định cách lọc giá, nhập hàng và hiển thị giá |
| D05 | Thanh toán và giao hàng thế nào? | Trả khi nhận hàng (COD), phí cố định cấu hình được. Phí mẫu 30.000 đ | Thanh toán trực tuyến cần thêm giao dịch và đối soát |
| D06 | Khi nào trừ kho và cho hủy đơn? | Trừ khi tạo đơn thành công. Khách tự hủy khi chờ xác nhận, quản trị viên có thể hủy trước khi giao cho đơn vị vận chuyển | Chi phối giao dịch database và hoàn kho |
| D07 | Xử lý giao thất bại và đổi trả ra sao? | Hàng giao thất bại được kiểm đếm trước khi nhập lại. Đổi trả sau giao thành công xử lý thủ công ở bản đầu | Nếu tự động hóa cần quy trình đổi, hoàn tiền và kiểm hàng |
| D08 | Trải nghiệm giao diện mong muốn? | Đã chọn tên YOLO và [thiết kế tham khảo trên Stitch](https://stitch.google.com/projects/384160729175727375), được phép điều chỉnh. Đề xuất ưu tiên điện thoại, ảnh dọc 4:5 | Duyệt [bản mẫu](design/DESIGN_SYSTEM.md), phân khúc và ảnh thật trước khi hoàn thiện trang chủ |
| D09 | Lưu ảnh ở đâu? | Cloudinary giữ file, Neon giữ mã ảnh, URL, thứ tự và màu liên quan | Ảnh hưởng luồng tải lên và dọn ảnh |
| D10 | Phần nào cần có trong lần demo đầu? | Quản trị nhập hàng → khách mua → nhân viên xử lý đơn → quản trị đối soát kho và COD | Xem danh sách P0 và P1 trong [phạm vi tính năng](product/FEATURES.md) |

## Quyết định dữ liệu đã duyệt

Chi tiết và tác động của từng lựa chọn nằm tại [mục 1 của thiết kế PostgreSQL](architecture/DATABASE_DESIGN.md).

| Mã | Quyết định | Liên quan |
|---|---|---|
| D11 | Một vai trò cho mỗi tài khoản. Giỏ khách vãng lai chỉ lưu trong trình duyệt trên thiết bị | D02, D03 |
| D12 | Mỗi sản phẩm thuộc một danh mục, dùng chung danh sách màu và kích cỡ | F02, F07 |
| D13 | Giá chung theo sản phẩm. Mỗi SKU theo màu và kích cỡ có một số dư và sổ biến động riêng | D01, D04 |
| D14 | Phí giao cố định cấu hình ở máy chủ, mẫu 30.000 đ mỗi đơn | D05 |
| D15 | Chỉ thu COD, đủ tiền một lần khi giao thành công. Đơn lưu người nhận, một địa chỉ văn bản và bản sao từng mặt hàng | D05, D06 |
| D16 | Kiểm đếm toàn đơn hoàn một lần, ghi số nhập lại theo từng dòng | D07 |
| D17 | Với dữ liệu đã phát sinh giao dịch, ngừng bán hoặc khóa và giữ lịch sử | BR01, BR07 |

## Quyết định kiến trúc

**D18 · Một ứng dụng duy nhất.** pnpm workspace chỉ có package gốc. Các API nằm trong Next.js App Router và sử dụng dịch vụ NestJS bên trong máy chủ Next.js. Xem [kiến trúc](architecture/SYSTEM_ARCHITECTURE.md).

**D19 · Màu, ảnh và cỡ.** Quản trị viên thêm màu bằng bảng chọn hoặc mã HEX. Mỗi màu đang bán có ảnh riêng dùng chung cho các cỡ S, M, L, XL, XXL. Không tạo cỡ khác. Áp dụng cho F07, F08, BR01 và T27.

**D20 · Danh mục và bộ sưu tập.** Hai danh mục chính cố định NAM và NỮ. Sản phẩm có đúng một danh mục và có thể thuộc nhiều bộ sưu tập độc lập hoặc không thuộc bộ nào. Xem F01, F07, BR01 và T28.

**D21 · Đường dẫn tự động.** Máy chủ tạo đường dẫn khi thêm sản phẩm, danh mục hoặc bộ sưu tập. Biểu mẫu quản trị không yêu cầu nhập hoặc chỉnh sửa đường dẫn. Xem F07, BR01 và T30.

**D22 · Hướng dẫn kích cỡ.** Tất cả sản phẩm dùng chung một bảng hướng dẫn. Tạm ẩn bảng trên cửa hàng và bỏ phần nhập số đo khi thêm, sửa sản phẩm. Giữ dữ liệu cũ. Xem F02, F07, BR01 và T26.

**D23 · SKU tự động.** Máy chủ cấp mã kho duy nhất khi tạo biến thể. Biểu mẫu không yêu cầu nhập mã. Xem F07, F08, BR01 và T31.

**D24 · Tên và ảnh danh mục.** NAM và NỮ là hai danh mục chính. Mỗi danh mục có một ảnh bắt buộc. Chỉ hiển thị tên danh mục, không ghép thêm tên danh mục chính. Xem F01, F07, BR01 và T29.

**D25 · Tồn kho trên biểu mẫu sản phẩm.** Quản trị viên nhập số lượng từng màu và kích cỡ khi thêm hoặc chỉnh sửa sản phẩm. Xem F07, F08, BR05 và T32.

**D26 · Ảnh sản phẩm.** Mỗi màu có tối đa 6 ảnh, tính cả ảnh chính và dùng chung cho mọi kích cỡ. Xem F07, BR01 và T34.

## Thứ tự đọc

| Muốn xem | Tài liệu |
|---|---|
| Vì sao xây dựng, bán cho ai và demo thế nào | [Yêu cầu sản phẩm](product/PRD.md) |
| Vai trò, màn hình và quyền thao tác | [Chức năng](product/FEATURES.md) · [Giao diện](design/DESIGN_SYSTEM.md) |
| Giá, giỏ hàng, đơn và tồn kho | [Quy tắc nghiệp vụ](product/BUSINESS_RULES.md) |
| Lựa chọn công nghệ, phân chia trách nhiệm | [Công nghệ](architecture/TECH_STACK.md) · [Kiến trúc](architecture/SYSTEM_ARCHITECTURE.md) |
| Bảng dữ liệu và API | [Sơ đồ ERD tương tác](architecture/DATABASE_ERD.html) · [Thiết kế PostgreSQL](architecture/DATABASE_DESIGN.md) · [REST API](architecture/API_DESIGN.md) |
| Thứ tự làm và cách nghiệm thu | [Lộ trình](product/ROADMAP.md) · [Kịch bản kiểm thử](testing/ACCEPTANCE_TESTS.md) |

[Tài liệu gốc của trường](muc-tieu-san-pham.docx) được giữ để đối chiếu khi chốt đề tài tốt nghiệp. Bản này chỉ đặc tả website bán hàng. Khi duyệt một quyết định, ghi phương án đã chọn tại đây rồi cập nhật nghiệp vụ, thiết kế và ca kiểm thử liên quan.
