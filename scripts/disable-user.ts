import { config } from "dotenv";
import { confirm, input } from "@inquirer/prompts";
import { disableAccount } from "../src/server/auth";
import { createDatabase } from "../src/server/database";

config({ path: [".env.local", ".env"], quiet: true });
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw Error();
  console.log("Cơ sở dữ liệu", new URL(url).hostname, new URL(url).pathname);
  const address = (await input({ message: "Email tài khoản cần khóa" }))
    .trim()
    .toLowerCase();
  const db = createDatabase(url);
  try {
    const user = await db.user.findUniqueOrThrow({
      where: { email: address },
      select: { role: true, fullName: true, status: true },
    });
    if (user.status === "DISABLED") {
      console.log("Tài khoản đã bị khóa.");
      return;
    }
    if (
      user.role === "ADMIN" &&
      (await db.user.count({ where: { role: "ADMIN", status: "ACTIVE" } })) <= 1
    ) {
      console.error(
        "Cần tạo quản trị viên khác trước khi khóa quản trị viên cuối cùng.",
      );
      process.exitCode = 1;
      return;
    }
    if (
      await confirm({
        message:
          "Khóa " +
          user.fullName +
          " (" +
          address +
          ") và thu hồi mọi phiên đăng nhập?",
        default: false,
      })
    ) {
      await disableAccount(db, address);
      console.log("Đã khóa tài khoản và thu hồi các phiên.");
    }
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => {
  console.error("Không khóa được tài khoản. Kiểm tra email và kết nối.");
  process.exitCode = 1;
});
