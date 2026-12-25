import { config } from "dotenv";
import { input, password, select } from "@inquirer/prompts";
import { registration, passwordHash } from "../src/server/auth";
import { createDatabase } from "../src/server/database";

config({ path: [".env.local", ".env"], quiet: true });
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw Error();
  console.log("Cơ sở dữ liệu", new URL(url).hostname, new URL(url).pathname);
  const role = await select<"ADMIN" | "STAFF">({
    message: "Vai trò",
    choices: [
      { value: "STAFF", name: "Nhân viên" },
      { value: "ADMIN", name: "Quản trị viên" },
    ],
  });
  const fullName = await input({ message: "Họ tên" });
  const email = await input({ message: "Email" });
  const secret = await password({ message: "Mật khẩu từ 10 đến 128 ký tự" });
  const parsed = registration.safeParse({ fullName, email, password: secret });
  if (
    !parsed.success ||
    secret !== (await password({ message: "Nhập lại mật khẩu" }))
  )
    throw Error();
  const db = createDatabase(url);
  try {
    await db.user.create({
      data: {
        role,
        fullName: parsed.data.fullName,
        email: parsed.data.email,
        passwordHash: await passwordHash(secret),
      },
    });
    console.log("Đã tạo tài khoản nội bộ.");
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  console.error(
    "Không tạo được tài khoản. Kiểm tra kết nối, họ tên, email chưa đăng ký và mật khẩu nhập lại.",
  );
  process.exitCode = 1;
});
