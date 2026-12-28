export const price = (raw: string | bigint) =>
  BigInt(raw).toLocaleString("vi-VN") + " đ";

export const when = (date: Date) =>
  date.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
