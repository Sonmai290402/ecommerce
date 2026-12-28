import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import nodemailer from "nodemailer";
import sharp from "sharp";
import { v2 as cloudinary } from "cloudinary";
import { fail, invalid } from "./errors";

export function localMode() {
  const { APP_ENV, DATABASE_URL } = process.env;
  return (
    (process.env.NODE_ENV === "development" && APP_ENV === "development") ||
    (APP_ENV === "test" &&
      !!DATABASE_URL &&
      new URL(DATABASE_URL).hostname === "127.0.0.1" &&
      new URL(DATABASE_URL).pathname.endsWith("_test"))
  );
}
const unavailable = (name: string) =>
  fail(503, "NOT_CONFIGURED", "Chưa cấu hình " + name + " trên máy chủ.");

export function mailSettings() {
  const {
    APP_URL,
    SMTP_HOST,
    SMTP_USER,
    SMTP_PASSWORD,
    SMTP_FROM,
    SMTP_PORT,
    APP_ENV,
  } = process.env;
  const local = localMode();
  const origin = new URL(
    APP_URL ||
      (local ? "http://localhost:3000" : unavailable("địa chỉ trang web")),
  ).origin;
  const test = APP_ENV === "test";
  if (!local && !origin.startsWith("https://")) unavailable("HTTPS");
  if ((test || !SMTP_HOST) && local)
    return {
      origin,
      send: async (_to: string, text: string) => {
        await mkdir(".local/mail", { recursive: true, mode: 0o700 });
        await writeFile(".local/mail/" + randomUUID() + ".txt", text, {
          mode: 0o600,
        });
      },
    };
  if (test || !SMTP_HOST || !SMTP_FROM) return unavailable("gửi thư");
  const port = Number(SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  });
  return {
    origin,
    send: async (to: string, text: string) => {
      await transport.sendMail({
        from: SMTP_FROM,
        to,
        subject: "Đặt lại mật khẩu YOLO",
        text,
      });
    },
  };
}

export async function uploadImage(file: File) {
  if (!file.size || file.size > 5242880) invalid("Chọn ảnh không quá 5 MB.");
  const data = await file.arrayBuffer();
  const input = sharp(Buffer.from(data), { limitInputPixels: 24000000 });
  const meta = await input
    .metadata()
    .catch(() => invalid("Không đọc được ảnh."));
  if (!["jpeg", "png", "webp"].includes(meta.format) || (meta.pages ?? 1) > 1)
    invalid("Chỉ nhận ảnh tĩnh JPEG, PNG hoặc WebP.");
  const bytes = await input
    .rotate()
    .resize({
      width: 2000,
      height: 2400,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 88 })
    .toBuffer()
    .catch(() => invalid("Ảnh bị lỗi."));
  const id = randomUUID();
  const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
    APP_ENV,
  } = process.env;
  if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET ||
    APP_ENV === "test"
  ) {
    if (!localMode()) return unavailable("Cloudinary");
    await mkdir(".local/uploads", { recursive: true });
    await writeFile(".local/uploads/" + id + ".webp", bytes);
    return {
      assetKey: "local/" + id,
      url: "https://yolo.invalid/uploads/" + id + ".webp",
    };
  }
  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });
  const result = await cloudinary.uploader
    .upload("data:image/webp;base64," + bytes.toString("base64"), {
      public_id: "yolo/" + id,
      overwrite: false,
      resource_type: "image",
    })
    .catch(() =>
      fail(503, "UPLOAD_FAILED", "Chưa thể tải ảnh lên Cloudinary."),
    );
  return { assetKey: result.public_id, url: result.secure_url };
}

// Chỉ thu hồi tệp mới của lần lưu thất bại, không xóa tệp đã được sử dụng.
export async function discardUpload(assetKey: string) {
  if (/^local\/[0-9a-f-]{36}$/.test(assetKey) && localMode())
    await unlink(".local/uploads/" + assetKey.slice(6) + ".webp");
  if (/^yolo\/[0-9a-f-]{36}$/.test(assetKey))
    await cloudinary.uploader.destroy(assetKey);
}
