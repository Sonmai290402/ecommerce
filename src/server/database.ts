import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Không ghi URL, thông báo gốc hoặc dữ liệu truy vấn vào log.
export function databaseErrorInfo(error: unknown) {
  const code =
    error && typeof error === "object" && "code" in error
      ? error.code
      : undefined;
  return {
    name: error instanceof Error ? error.name : "UnknownError",
    code:
      typeof code === "string" && /^[A-Z0-9_]{3,40}$/.test(code)
        ? code
        : undefined,
  };
}

export function createDatabase(connectionString = process.env.DATABASE_URL) {
  connectionString = connectionString
    ?.trim()
    .replace(/^"(.+)"$|^'(.+)'$/, "$1$2");
  if (!connectionString)
    throw new Error("Chưa cấu hình kết nối cơ sở dữ liệu.");
  const adapter = new PrismaPg({
    connectionString,
    max: 5,
    connectionTimeoutMillis: 10000,
  });
  return new PrismaClient({ adapter });
}
