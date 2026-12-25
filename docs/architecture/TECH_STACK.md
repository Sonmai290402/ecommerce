# Công nghệ của website bán hàng

## Quyết định đã chốt

| Thành phần | Lựa chọn | Trách nhiệm |
|---|---|---|
| API và nghiệp vụ | Next.js Route Handlers và NestJS | Xử lý HTTP trong Next.js, cung cấp dịch vụ nghiệp vụ trong cùng tiến trình theo D18 |
| ORM | Prisma ORM | Mô hình dữ liệu, truy vấn, giao dịch và lịch sử migration |
| Database | PostgreSQL do Neon vận hành | Lưu dữ liệu nghiệp vụ cho toàn bộ cửa hàng, gồm cả thông tin ảnh |

Cloudinary đã được chọn để lưu tệp ảnh. Neon lưu mã ảnh, URL, thứ tự và màu liên quan.

Đã liên kết Neon CLI với dự án của cửa hàng. Database `form_dev` trên nhánh `development` dùng cho phát triển. Cấu hình tạo bởi CLI phản ánh các dịch vụ có trên Neon. Ứng dụng hiện chỉ dùng PostgreSQL.

## Hiện trạng và lựa chọn đề xuất

[package.json](../../package.json) hiện có Next.js, React, TypeScript, Tailwind CSS, ESLint và pnpm. Đã tích hợp NestJS, Prisma 7 và bộ điều hợp PostgreSQL trong cùng package. Mốc 2 dùng Zod kiểm tra đầu vào, Argon2id băm mật khẩu, cookie HttpOnly chứa mã phiên ngẫu nhiên, PostgreSQL giữ mã băm để thu hồi phiên. Sharp chuẩn hóa ảnh WebP trước khi tải qua SDK Cloudinary. Nodemailer gửi thư qua SMTP. Kiểm thử dùng node:test và HTTP trên bản dựng Next.js. Các lựa chọn bổ sung dưới đây còn mở.

| Nhu cầu | Đề xuất | Khi nào thêm |
|---|---|---|
| Thành phần giao diện | shadcn/ui, Lucide | Khi dựng nút, hộp thoại, chọn size và form |
| Form | React Hook Form nếu biểu mẫu phức tạp hơn | Đăng ký, thông tin giao hàng và quản trị sản phẩm |
| Dữ liệu phía client | TanStack Query cho truy vấn và cập nhật, Zustand cho giỏ khách và trạng thái UI dùng chung | Khi cần đồng bộ giỏ, tồn và thao tác quản trị |
| Danh sách | URL giữ bộ lọc, phân trang. TanStack Table cho bảng quản trị phức tạp | Khi triển khai danh mục và quản trị |
| Kiểm thử | Playwright | API, giao dịch và luồng trình duyệt |
| Phát triển | Docker cho PostgreSQL cục bộ nếu cần | Khi dựng môi trường riêng |

Bản đầu dùng PostgreSQL cho giỏ tài khoản, phiên và lịch sử đơn. Redis, BullMQ, Socket.IO và cổng thanh toán trực tuyến chỉ xem xét khi phát sinh yêu cầu cụ thể.

## Kết nối Neon qua Prisma

| Môi trường | Dữ liệu | Cách dùng |
|---|---|---|
| Phát triển | Nhánh Neon riêng với dữ liệu mẫu hoặc PostgreSQL local | Soạn và thử migration |
| Kiểm thử | Database tách biệt, có thể tái tạo | Chạy test, mô phỏng đồng thời và đặt lại dữ liệu mẫu |
| Triển khai | Database Neon dành riêng cho website | Áp dụng migration đã kiểm thử, không chạy seed thử nghiệm |

Dùng `DATABASE_URL` cho kết nối qua pool của ứng dụng và `DATABASE_URL_UNPOOLED` (dự phòng `DIRECT_URL`) cho kết nối trực tiếp của Prisma CLI khi chạy migration. Hai URL của cùng môi trường phải trỏ đúng cùng nhánh và database. Xem [cấu hình Prisma](../../prisma.config.ts). Xem [hướng dẫn Prisma với Neon](https://neon.com/docs/guides/prisma).

Chỉ backend và quy trình migration được nhận chuỗi kết nối phù hợp. Không đưa chúng vào trình duyệt, biến `NEXT_PUBLIC_*`, log hoặc Git. [Cấu hình mẫu](../../.env.example) chỉ dùng giá trị giả.
