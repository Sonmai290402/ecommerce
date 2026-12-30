"use client";
import { Button } from "@/components/ui/button";

import { accountPanel, accountHeading } from "@/components/forms/styles";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className={accountPanel}>
      <h1 className={accountHeading}>Chưa thể tải trang</h1>
      <p className="text-[14px] text-muted-foreground">
        Vui lòng kiểm tra kết nối rồi thử lại.
      </p>
      <Button
        variant="outline"
        size="form"
        type="button"
        className="mt-2 mr-2 mb-3"
        onClick={reset}
      >
        Thử lại
      </Button>
    </section>
  );
}
