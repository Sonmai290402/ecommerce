import { Banknote, Headset, Truck } from "lucide-react";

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
    icon: Headset,
    title: "Hỗ trợ khách hàng",
    text: "Tư vấn qua điện thoại và email.",
  },
];

export function StoreServices() {
  return (
    <section
      aria-label="Dịch vụ của YOLO"
      className="mx-[calc(50%-50cqw)] mt-8 -mb-11 bg-muted py-8 tablet:-mb-18 laptop:mt-18 desktop:py-14"
    >
      <ul className="mx-auto grid w-[calc(100%-2rem)] max-w-[1232px] grid-cols-1 gap-6 tablet:grid-cols-3">
        {services.map(({ icon: Icon, title, text }) => (
          <li
            key={title}
            className="flex gap-4"
          >
            <Icon className="size-6 tablet:size-7" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold tablet:text-base">
                {title}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground tablet:text-sm">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
