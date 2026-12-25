# Hướng dẫn làm việc với repository

## Hiện trạng

- Đọc [mục lục quyết định](docs/README.md) để phân biệt lựa chọn đã chốt với phương án chờ duyệt. Hướng dẫn mới của chủ dự án được ưu tiên.
- Trọng tâm hiện tại là bán quần áo. Backend đã chọn NestJS, Prisma ORM và PostgreSQL trên Neon.
- Kiểm tra [package.json](package.json) và cấu trúc thật trước khi chạy lệnh. Thư mục trong bản thiết kế có thể chưa tồn tại.

## Khi thay đổi sản phẩm

- Dùng mã D cho quyết định, F cho tính năng, BR cho quy tắc và T cho ca kiểm thử. Giữ mã ổn định để đối chiếu khi sửa.
- Khi một quyết định thay đổi, cập nhật các phần chịu ảnh hưởng trong [nghiệp vụ](docs/product/BUSINESS_RULES.md), [schema dự kiến](docs/architecture/DATABASE_DESIGN.md), [API](docs/architecture/API_DESIGN.md) và [kiểm thử](docs/testing/ACCEPTANCE_TESTS.md).
- Viết tài liệu nghiệp vụ bằng tiếng Việt. Toàn bộ nội dung hiển thị ở cửa hàng, trang quản trị và email hệ thống chỉ dùng tiếng Việt có dấu. Ánh xạ mã trạng thái và mã lỗi nội bộ sang nhãn tiếng Việt.
- Dùng pnpm cho mã TypeScript hiện có. Với thay đổi mã, chọn các lệnh kiểm tra khai báo trong package tương ứng. Với thay đổi tài liệu, kiểm tra liên kết, ví dụ và tính nhất quán.
- Giữ bí mật kết nối Neon ở phía máy chủ. Dùng dữ liệu mẫu và database riêng khi kiểm thử, nhất là các ca đặt hàng đồng thời và hoàn kho.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
