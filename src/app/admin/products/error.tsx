"use client";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-background p-8 text-center">
      <p role="alert">Không thể tải thông tin sản phẩm.</p>
      <Button onClick={() => retry()}>Thử lại</Button>
    </section>
  );
}
