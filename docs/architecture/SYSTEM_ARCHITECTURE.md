# Kiến trúc website bán hàng

**D18 · Một ứng dụng Next.js** phục vụ cả giao diện và REST API. Route Handlers chạy trên Node.js và gọi dịch vụ NestJS trong cùng tiến trình. NestJS dùng Prisma để truy cập PostgreSQL. Mốc 2 dùng AuthService, CatalogService và AdminService. Các trang nội bộ đọc phiên và gọi dịch vụ phía máy chủ. API ghi kiểm tra quyền và dữ liệu đầu vào. Cloudinary và SMTP có cấu hình riêng cho máy chủ.

```mermaid
flowchart LR
    Customer[Khách hàng] --> Web[Next.js]
    Staff[Nhân viên xử lý đơn] --> Web
    Admin[Quản trị viên] --> Web
    Web -->|/api/v1| Routes[Next.js Route Handlers]
    Routes -->|Gọi nội bộ| API[Dịch vụ NestJS]
    API --> ORM[Prisma Client]
    ORM --> DB[(Neon PostgreSQL)]
    API -->|Tải ảnh| Media[Cloudinary]
    Media -->|Ảnh công khai| Web
    API --> Mail[Dịch vụ email]
```

## Ranh giới trách nhiệm

| Module NestJS đề xuất | Dữ liệu và thao tác phụ trách |
|---|---|
| Auth, Users | Xác thực, phiên đăng nhập, quyền và hồ sơ. Lấy người mua từ phiên đã xác minh |
| Catalog, Media | Danh mục, sản phẩm, bảng size, ảnh, giá chung của sản phẩm và SKU. Kiểm tra điều kiện công khai |
| Inventory | Điều chỉnh tồn, kiểm tra số lượng và ghi sổ kho. Nhận cùng giao dịch Prisma với Orders khi bán hoặc hoàn |
| Cart | Giỏ tài khoản và gộp giỏ khách. Không cam kết giữ tồn |
| Orders | Báo giá, tạo đơn, kiểm tra quyền theo BR08, chuyển trạng thái theo BR06, ghi nhận thu COD và điều phối hoàn kho |
| Reports | Đọc dữ liệu đã ghi nhận để tính tổng quan theo BR07 |

## Từ giỏ hàng đến đơn COD

```mermaid
sequenceDiagram
    actor K as Khách
    participant W as Next.js
    participant A as NestJS
    participant D as PostgreSQL qua Prisma
    K->>W: Xem lại giỏ và địa chỉ
    W->>A: Yêu cầu báo giá
    A->>D: Đọc giỏ, SKU và giá sản phẩm
    A-->>W: Tiền hàng, phí giao và mã báo giá
    K->>W: Xác nhận đặt hàng
    W->>A: Mã báo giá, người nhận, mã yêu cầu
    A->>D: Mở giao dịch và kiểm tra yêu cầu
    alt Yêu cầu đã hoàn tất, nội dung khớp
        D-->>A: Đơn đã có
        A-->>W: Trả lại mã đơn cũ
    else Giỏ thay đổi, giá thay đổi hoặc thiếu tồn
        A->>D: Hoàn tác giao dịch
        A-->>W: Nêu dòng cần sửa hoặc báo giá lại
    else Có thể đặt hàng
        A->>D: Trừ tồn có điều kiện, ghi đơn, sổ kho và cập nhật giỏ
        D-->>A: Xác nhận giao dịch
        A-->>W: Mã đơn mới
    end
    W-->>K: Hiển thị kết quả
```

## Hành vi khi gặp sự cố

- **Mất kết nối sau khi đặt**. Giao diện giữ mã yêu cầu cho đến khi nhận kết quả. Gửi lại cùng nội dung để lấy đơn cũ. Nếu khách sửa giỏ, báo giá lại và dùng mã mới.
- **Kho ảnh gặp lỗi**. Giữ sản phẩm ở dạng nháp nếu thiếu ảnh bắt buộc. Chỉ ghi liên kết sau khi tải thành công. Nếu ghi database thất bại, đánh dấu ảnh chưa liên kết để dọn.
- **Dữ liệu hiển thị bị cũ**. Có thể lưu tạm danh sách sản phẩm. Kiểm tra giá và tồn tại thời điểm đặt bằng dữ liệu trong PostgreSQL. Không dùng bộ nhớ đệm dùng chung cho giỏ và đơn cá nhân.

## Tổ chức mã nguồn

- [Workspace pnpm](../../pnpm-workspace.yaml) chỉ chứa package gốc. Một lệnh `pnpm dev` chạy cả giao diện và API.
- [`src/app`](../../src/app) khai báo đường dẫn và các tệp đặc biệt của Next.js. Mỗi `page.tsx` chỉ nhập và hiển thị một màn hình, chuyển tiếp `params` hoặc `searchParams` khi cần. Ví dụ, [trang giỏ hàng](../../src/app/cart/page.tsx) hiển thị [Cart](../../src/modules/app/Cart/index.tsx).
- [`src/modules`](../../src/modules) chia màn hình theo cửa hàng (`app`), xác thực (`auth`) và quản trị (`admin`). Mỗi màn hình có `index.tsx`. Đặt thành phần và logic riêng của tính năng bên cạnh màn hình đó. Mỗi trang quản trị [kiểm tra quyền](../../src/modules/admin/workspace.ts) trước khi đọc dữ liệu nghiệp vụ.
- [`src/components`](../../src/components) chứa [bố cục](../../src/components/layout/index.tsx), biểu mẫu, bộ chọn số lượng và các thành phần dùng chung. Hàm định dạng dùng chung nằm trong [`src/lib`](../../src/lib/format.ts).
- Dùng trực tiếp các lớp tiện ích Tailwind CSS trong `className`. Đặt nhóm tiện ích dùng lặp lại cạnh component hoặc module. [`src/app/globals.css`](../../src/app/globals.css) giữ cấu hình nền của Next.js, khai báo Tailwind và các biến giao diện dùng chung. [Layout gốc](../../src/app/layout.tsx) nhập tệp này một lần.
- [Danh sách sản phẩm](../../src/modules/app/Products/Catalog.tsx) gọi API cùng nguồn. Mỗi [`route.ts`](../../src/app/api/v1/products/route.ts) xuất phương thức HTTP từ [`src/server/routes`](../../src/server/routes). Các hàm xử lý yêu cầu kiểm tra đầu vào, xác thực khi cần và trả phản hồi HTTP. Dịch vụ kiểm tra quyền vì NestJS chạy ở chế độ ứng dụng độc lập và không tự áp dụng guard HTTP cho Next.js.
- [AppModule](../../src/server/app.module.ts) dùng `NestFactory.createApplicationContext` khi có yêu cầu đầu tiên và dùng chung dịch vụ theo tiến trình. Không có cổng NestJS riêng. [CatalogService](../../src/server/catalog.ts) truy vấn dữ liệu công khai qua Prisma.
- [Schema](../../prisma/schema.prisma), [migration](../../prisma/migrations/20261225000000_initial/migration.sql) và [seed](../../prisma/seed.ts) ở thư mục `prisma`. Mã sinh tại `src/generated/prisma` được bỏ qua trong Git. Trình duyệt chỉ nhận dữ liệu đã chuyển sang JSON.

Xem thêm [thiết kế dữ liệu](DATABASE_DESIGN.md), [hợp đồng API](API_DESIGN.md) và [lựa chọn công nghệ](TECH_STACK.md).
