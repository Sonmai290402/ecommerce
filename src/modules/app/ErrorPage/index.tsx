"use client";

import {
  accountPanel,
  accountHeading,
  secondaryButton,
} from "@/components/forms/styles";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className={accountPanel}>
      <h1 className={accountHeading}>Chưa thể tải trang</h1>
      <p className="text-[14px] text-[#606060]">
        Vui lòng kiểm tra kết nối rồi thử lại.
      </p>
      <button className={`${secondaryButton} mt-2 mr-2 mb-3`} onClick={reset}>
        Thử lại
      </button>
    </section>
  );
}
