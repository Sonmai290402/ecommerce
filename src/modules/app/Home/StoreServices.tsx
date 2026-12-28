import { Banknote, Headset, Ruler, Truck } from "lucide-react";

const services = [
  {
    icon: Truck,
    title: "Giao hàng toàn quốc",
    text: "Vận chuyển đến các tỉnh thành trên cả nước.",
  },
  {
    icon: Banknote,
    title: "Thanh toán khi nhận hàng",
    text: "Thanh toán trực tiếp khi nhận đơn hàng.",
  },
  {
    icon: Ruler,
    title: "Hướng dẫn chọn kích cỡ",
    text: "Đối chiếu số đo với bảng kích cỡ từng mẫu.",
  },
  {
    icon: Headset,
    title: "Hỗ trợ khách hàng",
    text: "Tư vấn qua điện thoại và email.",
  },
];

export function StoreServices() {
  return (
    <section
      aria-label="Dịch vụ của YOLO"
      className="mx-[calc(50%-50cqw)] mt-8 -mb-11 bg-surface py-8 tablet:-mb-18 laptop:mt-18 desktop:py-14"
    >
      <ul className="mx-auto grid w-[calc(100%-2rem)] max-w-[1232px] grid-cols-2 gap-x-3 gap-y-7 tablet:gap-6 desktop:grid-cols-4">
        {services.map(({ icon: Icon, title, text }) => (
          <li
            key={title}
            className="flex flex-col gap-1.5 tablet:flex-row tablet:gap-4"
          >
            <Icon className="size-6 tablet:size-7" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold tablet:text-base">
                {title}
              </h2>
              <p className="mt-1 text-xs text-neutral-600 tablet:text-sm">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
