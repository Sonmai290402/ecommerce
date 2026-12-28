import Link from "next/link";
export default function NotFound() {
  return (
    <>
      <h1 className="mb-7 text-[clamp(28px,4vw,46px)] leading-[1.15] font-bold tracking-[-0.04em]">
        Không tìm thấy trang
      </h1>
      <Link className="hover:text-primary" href="/">
        ← Về cửa hàng
      </Link>
    </>
  );
}
