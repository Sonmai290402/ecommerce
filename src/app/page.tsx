import { Catalog } from "./catalog";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="shop home">
      <section className="campaign">
        <Image
          src="/demo/campaign.webp"
          width={1254}
          height={658}
          alt="Áo thun đỏ rượu và trắng phối cùng quần dáng suông"
          preload
          unoptimized
        />
        <div>
          <span>FORM · Trang phục hằng ngày</span>
          <h1>
            MẶC CHẤT
            <br />
            SỐNG RIÊNG
          </h1>
          <Link className="primary" href="/products">
            Khám phá ngay <ArrowRight size={19} />
          </Link>
        </div>
      </section>
      <Suspense fallback={<p>Đang tải sản phẩm…</p>}>
        <Catalog home />
      </Suspense>
    </div>
  );
}
