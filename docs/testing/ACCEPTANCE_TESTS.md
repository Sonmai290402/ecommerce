# Kịch bản nghiệm thu bản bán hàng

**T01–T34 chưa chạy trọn bộ.** Xem phạm vi đã tự động hóa bên dưới. Dùng môi trường riêng và khôi phục dữ liệu mẫu trước mỗi ca độc lập.

## Kiểm tra nền tảng mốc 1

Ở mốc 2, [kiểm thử HTTP](../../test/phase2.integration.ts) chạy bằng `pnpm test:phase2` sau build trên PostgreSQL cục bộ. Bao phủ tạo sản phẩm và ảnh cục bộ (T01), đặt lại mật khẩu với hai yêu cầu đồng thời (T15), sổ kho và hai lần giảm chiếc cuối (T17), phần phân quyền và giá chung của T14, T19–T21. Cần nghiệm thu riêng SMTP, Cloudinary và giao diện trên các kích thước màn hình.

Ở mốc 3, [kiểm thử HTTP](../../test/phase3.integration.ts) chạy bằng `pnpm test:phase3` trên PostgreSQL riêng đã seed. Bao phủ T02, phần dữ liệu T03, T04, phần giỏ của T20–T21, gửi đồng thời cùng mã gộp, đổi nội dung cùng mã, sửa số lượng theo phiên bản, giá đã thay đổi và hàng ẩn. Kiểm tra trên trình duyệt ở 360 px và 1440 px cho phần cửa hàng của T16.

Ở mốc 4, chạy [kiểm thử đặt hàng](../../test/phase4.integration.ts) bằng `pnpm test:phase4` sau build trên PostgreSQL cục bộ đã seed. Bao phủ T05–T10, phần khách tự hủy của T11, quyền xem đơn T14, giá cũ T20 và đổi phí T23. Kiểm tra cả HTML của trang thanh toán, xác nhận, danh sách và chi tiết. T16 cần kiểm tra thêm trên trình duyệt, gồm thao tác đóng hộp thoại bằng “Giữ đơn hàng” và xác nhận bằng “Hủy đơn hàng”.

Xem [hướng dẫn chạy](../../README.md). `pnpm check` kiểm tra cấu trúc và chạy [kiểm thử PostgreSQL](../../test/postgres.test.ts) nếu có `TEST_DATABASE_URL`. Tập dữ liệu mẫu mốc 1 gồm hai sản phẩm, ba SKU và một tài khoản quản trị bị khóa để ghi sổ kho. Dữ liệu tài khoản và đơn đầy đủ cho T01–T27 sẽ được bổ sung khi triển khai từng tính năng.

## Dữ liệu đầu vào

- Hai tài khoản khách A và B, một nhân viên, một quản trị viên, một trình duyệt chưa đăng nhập.
- Áo thun Cotton có SKU `AT001-WHT-M` trắng M, tồn 3 và `AT001-BLK-L` đen L, tồn 1. Cả hai giá 350.000 đ, không có trắng L.
- Phí giao mẫu 30.000 đ một đơn, COD. Dùng địa chỉ, điện thoại giả lập và hộp thư thử nghiệm.

## Các ca cần đạt

| Mã | Liên quan | Thao tác | Kết quả mong đợi |
|---|---|---|---|
| T01 | F07, F08 · BR01 | Admin tạo áo với giá chung, tải ảnh theo màu lên Cloudinary, hai SKU và nhập kho. Thử thêm SKU trùng màu, size | Chỉ một biến thể mỗi tổ hợp. Neon lưu đúng mã ảnh, URL, thứ tự và màu. Tồn và lịch sử nhập đúng |
| T02 | F01 · BR02 | Lọc trắng L, sau đó trắng M với giá tối đa 400.000 đ | Lần đầu không có mẫu áo, lần sau có đúng mẫu |
| T03 | F02 · BR01 | Chọn trắng M rồi đổi sang đen | Đổi bộ ảnh, bỏ size M, chỉ cho chọn L để mua |
| T04 | F03, F04 · BR03 | Giỏ A có một trắng M. Giỏ khách có một trắng M. Đăng nhập A và gửi lại cùng yêu cầu gộp | Tổng hai chiếc, kho vẫn ba. Đăng xuất không lộ giỏ A |
| T05 | F05 · BR04 | A đặt hai trắng M | Đơn PENDING, UNPAID, tổng 730.000 đ, trắng M còn một, đen L còn một. Giỏ đã mua được xóa |
| T06 | F05 · BR05 | A và B đồng thời đặt chiếc đen L cuối | Một đơn thành công, một lỗi thiếu hàng. Tồn 0, một dòng xuất bán |
| T07 | F05 · BR05 | A đặt cả hai SKU sau khi B mua hết đen L | A không có đơn mới, trắng M không bị trừ, giỏ A còn nguyên |
| T08 | F05 · BR05 | Gửi lại cùng yêu cầu đặt sau khi mất phản hồi. Thử đổi nội dung nhưng giữ mã | Cùng yêu cầu trả đúng đơn cũ. Nội dung khác bị từ chối, không trừ lần hai |
| T09 | F05 · BR04 | Đổi giá sản phẩm sau báo giá, thử gửi tổng tiền tự sửa | Không ghi nhận giá tự khai. Báo giá lại và chờ xác nhận trước khi tạo đơn |
| T10 | F06 · BR06 | A đặt một trắng M rồi gửi hủy hai lần khi chờ xác nhận | Đơn CANCELLED, kho trở lại ba, chỉ một dòng nhập lại |
| T11 | F06, F09 · BR06 | Admin xác nhận đơn. A tự hủy hoặc Admin chuyển thẳng từ CONFIRMED sang DELIVERED | Cả hai thao tác bị từ chối, trạng thái và kho giữ nguyên |
| T12 | F09, F10 · BR07 | Giao thành công đơn hai áo trắng M, gửi lại yêu cầu ghi nhận giao thành công rồi sửa giá và tạm ngừng bán áo | Tổng COD chỉ tăng 730.000 đ một lần đúng ngày thu. Đơn cũ giữ giá cũ, tồn một |
| T13 | F09 · BR06 | Nhân viên ghi nhận hai áo trắng M giao thất bại, nhận lại một chiếc tốt và một hỏng | Khi RETURNING tồn một. Khi RETURNED tồn hai, có ghi chú hàng hỏng, không tăng tiền thu |
| T14 | F03, F06 · BR07 | B đọc đơn A bằng mã. B tự gửi API sửa giá | API trả 404 cho đơn, 403 cho thao tác quản trị. Dữ liệu không thay đổi |
| T15 | F03 | Đặt lại mật khẩu, thử dùng lại mã rồi đăng nhập bằng mật khẩu cũ | Mã cũ và mật khẩu cũ đều không dùng được. Mật khẩu mới đăng nhập được |
| T16 | F01–F06 | Đi hết luồng mua ở chiều rộng 360 px và 1440 px, thử dùng bàn phím | Không tràn ngang trang, đọc được giá, chọn size và hoàn thành đơn |
| T17 | F08 · BR05 | Admin trừ kho nhiều hơn số có thể bán, sau đó thử điều chỉnh thiếu lý do | Cả hai yêu cầu bị từ chối, tồn không âm và sổ kho không có dòng thừa |
| T18 | F01–F10 · Ngôn ngữ | Duyệt cửa hàng, tài khoản và trang quản trị. Thử form sai, giỏ trống, đơn chờ xác nhận, trang lỗi và email đặt lại mật khẩu | Nội dung hiển thị bằng tiếng Việt có dấu, kể cả phân trang và nhãn trợ năng. Không lộ mã trạng thái hoặc thông báo tiếng Anh mặc định |
| T19 | F03, F07–F10 · BR06, BR08 | Nhân viên tìm đơn, xác nhận, giao và ghi thu COD. Thử hủy đơn chờ, sửa sản phẩm, ảnh, SKU, điều chỉnh tồn và xem báo cáo qua API quản trị | Xử lý đơn thành công, lịch sử đúng người. Các yêu cầu trái quyền trả 403, dữ liệu giữ nguyên. Quản trị viên đối soát được kho và COD |
| T20 | F01, F02, F05, F07, F08 · BR01–BR04 | Đổi giữa trắng M và đen L. Thử đặt giá riêng qua API biến thể. Admin sửa giá sản phẩm thành 420.000 đ rồi lọc tối đa 400.000 đ | Ban đầu cùng giá 350.000 đ. API từ chối giá riêng với 400. Cả hai cùng đổi giá và mẫu áo biến mất khỏi kết quả. Báo giá mới lấy 420.000 đ/chiếc, đơn cũ giữ giá cũ |
| T21 | F01, F03–F05 · BR03, BR08 | Khách chưa đăng nhập xem hàng, thêm vào giỏ, thử gọi API đặt đơn và đăng ký với vai trò STAFF hoặc ADMIN | Giỏ lưu trên thiết bị. Đặt đơn trả 401, không trừ tồn. Không thể tự cấp vai trò nội bộ |
| T22 | F06, F09 · BR06 | Với đơn đã xác nhận, thử hủy bằng tài khoản nhân viên rồi quản trị viên. Với đơn đang giao, thử hủy bằng quản trị viên | Nhân viên bị từ chối. Quản trị viên hủy được đơn đầu, hoàn kho một lần. Đơn đang giao giữ nguyên |
| T23 | F05 · BR04 | Đổi phí cấu hình từ 30.000 đ sang 40.000 đ sau báo giá hai áo trắng M, rồi xác nhận lại | Báo giá lại 740.000 đ trước khi đặt, chỉ thu một lần phí giao. Đơn cũ không đổi |
| T24 | D16 · BR06 | Đặt một trắng M và một đen L, giao thất bại và chuyển sang đang hoàn. Thử nhận thiếu dòng, trùng dòng, rồi nhận đủ với trắng M tốt và đen L hỏng có ghi chú. Gửi lại yêu cầu | Hai lần sai giữ nguyên tồn trắng M là 2, đen L là 0. Sau khi nhận đủ và gửi lại, tồn lần lượt là 3 và 0. Chỉ một lần ghi nhận hoàn, không thu COD |
| T25 | D11, D12, D17 · BR01, BR03 | Tạo hai mẫu cùng danh mục, cùng mã màu và kích cỡ. Khách thêm vào giỏ trước đăng nhập rồi mua sau đăng nhập. Sau khi giao, ngừng bán SKU và khóa tài khoản khách | Giỏ khách vãng lai chỉ có trong trình duyệt. Quản trị viên vẫn tra được thông tin lúc mua, lịch sử đơn và sổ kho |
| T26 | D22 · F02, F07 · BR01 | Quản trị viên tạo và mở bán mẫu có ảnh và biến thể, không nhập số đo. Sửa mẫu có số đo cũ. Sau khi lưu, bấm “Thêm sản phẩm” và tạo tiếp một mẫu khác mà không tải lại trang. Lọc theo danh mục, trạng thái sản phẩm (Bản nháp, Đang bán, Tạm ngừng bán) và SKU. Thử bỏ SKU đã lưu, sau đó sửa hợp lệ rồi gửi lại phiên bản cũ | Tạo và mở bán thành công. Không hiển thị hướng dẫn kích cỡ. Số đo cũ được giữ nguyên. Mỗi lần mở form thêm mới, các trường trở về mặc định, không giữ ảnh, màu hay cỡ cũ và nút lưu sẵn sàng. Danh sách trả đúng mẫu. Bỏ SKU bị từ chối và giữ nguyên dữ liệu. Lần sửa hợp lệ thành công, phiên bản cũ trả 409. Các trang quản trị không hiển thị khung cửa hàng |
| T27 | D19 · F07, F08 · BR01 | Dán #FFF, chọn màu bằng bảng màu, thử mã không hợp lệ. Tạo áo trắng S, M và đen L. Thử thiếu ảnh đen, gán ảnh ngoài bảng màu của áo và thêm cỡ XS | Xem trước cập nhật tức thì. Chỉ có S, M, L, XL, XXL. Hai cỡ trắng chung ảnh, đổi sang đen chỉ thấy ảnh đen. Không chấp nhận dữ liệu sai |
| T28 | D20 · F01, F07 · BR01 | Gán áo NAM vào hai BST và áo NỮ vào một BST chung. Lọc, ẩn BST rồi bỏ chọn toàn bộ. Thử tạo danh mục chính khác và dùng tài khoản nhân viên | Lọc đúng giao giữa danh mục chính và BST. Ẩn BST không làm ẩn áo. Bỏ chọn xóa liên kết, không xóa sản phẩm. Danh mục chính sai trả 400 và nhân viên bị từ chối |
| T29 | D20, D24 · F01, F07 · BR01 | Tạo danh mục có ảnh, thử thiếu ảnh hoặc ảnh lỗi. Đổi tên, thay ảnh và kiểm tra trang chủ. Xóa danh mục trống, danh mục có sản phẩm và thử bằng tài khoản nhân viên. Đổi danh mục chính khi sửa sản phẩm | Thiếu ảnh hoặc ảnh lỗi trả 400. Đổi tên giữ ảnh cũ. Ảnh mới hiển thị cùng tên riêng của danh mục. Xóa lần lượt trả 200, 409, 403. Đổi danh mục chính xóa lựa chọn danh mục cũ. API từ chối thiếu hoặc sai danh mục chính với 400 |
| T30 | D21 · F07 · BR01 | Tạo đồng thời hai sản phẩm tên “Áo thun đen trơn” trong dữ liệu trống. Gửi đường dẫn tự đặt qua API sửa, sau đó chỉ đổi tên | Nhận `ao-thun-den-tron` và `ao-thun-den-tron-2`. Yêu cầu tự đặt đường dẫn trả 400. Đổi tên vẫn giữ liên kết cũ |
| T31 | D23 · F07, F08 · BR01 | Lưu sản phẩm có biến thể, thêm cỡ khác qua API, đổi tên sản phẩm. Thử gửi `sku` thủ công ở cả hai luồng tạo | Mỗi biến thể có SKU riêng, đổi tên giữ nguyên mã, gửi mã thủ công trả 400. Khách xem sản phẩm và giỏ hàng không thấy SKU |
| T32 | D25 · F07, F08 · BR05 | Tạo mẫu với 7 chiếc, sửa về 0, thêm cỡ khác có 4 chiếc. Hủy ở hộp xác nhận rồi lưu lại. Thử số âm, số lẻ, thiếu lý do và lưu sau khi kho đã thay đổi | Hủy vẫn giữ dữ liệu trên biểu mẫu và chưa thay đổi kho. Tồn đầu kỳ ghi RECEIPT, điều chỉnh ghi ADJUSTMENT đúng chênh lệch, người và lý do. Giá trị sai trả 400. Xung đột trả 409, không lưu dở dang. Dòng không chỉnh giữ số lượng mới nhất |
| T33 | D19 · F07 · BR01 | Thêm nhiều ảnh cho hai màu. Chọn ảnh cuối làm ảnh chính của màu đầu, lưu và mở lại. Đổi ảnh chính rồi xem trang chi tiết | Ảnh được chọn lên đầu màu tương ứng, giữ thứ tự ảnh còn lại và ảnh màu khác. Trang chi tiết mở đúng ảnh khi đổi màu |
| T34 | D26 · F07 · BR01 | Tải 7 ảnh cùng màu. Khi đã có 5 ảnh, gửi đồng thời hai yêu cầu thêm ảnh. Thêm ảnh cho màu khác rồi chuyển sang màu đã đủ | Từ chối lượt 7 ảnh. Chỉ một yêu cầu đồng thời thành công. Màu khác vẫn thêm được ảnh. Không chuyển được vào màu đã đủ 6 ảnh |

## Cách ghi nhận

T06–T08 cần chạy ở mức API với PostgreSQL thật trong môi trường thử nghiệm. Dùng hai phiên độc lập cho T06 và đối chiếu bảng đơn, dòng hàng, sổ kho sau khi cả hai yêu cầu kết thúc. T16 cần quan sát trên trình duyệt. Khi chạy, ghi mã ca, phiên bản mã nguồn, môi trường, kết quả thực tế và bằng chứng đã loại thông tin cá nhân.

Tham chiếu [tính năng](../product/FEATURES.md), [nghiệp vụ](../product/BUSINESS_RULES.md) và [dữ liệu](../architecture/DATABASE_DESIGN.md).
