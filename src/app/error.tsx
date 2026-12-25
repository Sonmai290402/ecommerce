"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="account panel">
      <h1>Chưa thể tải trang</h1>
      <p>Vui lòng kiểm tra kết nối rồi thử lại.</p>
      <button onClick={reset}>Thử lại</button>
    </section>
  );
}
