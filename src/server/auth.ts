import { randomBytes, createHash } from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { z } from "zod";
import type { PrismaClient, UserRole } from "../generated/prisma/client";
import { fail, forbidden, invalid } from "./errors";
import { mailSettings } from "./integrations";

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z.string().min(10).max(128);
const profile = z.strictObject({
  fullName: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .regex(/^\+?\d{9,15}$/)
    .nullish(),
});
export const registration = profile.extend({ email, password });
export const passwordHash = (value: string) =>
  hash(value, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
const token = () => randomBytes(32).toString("hex");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const select = {
  id: true,
  fullName: true,
  email: true,
  phone: true,
  role: true,
} as const;
export type Account = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
};
export const cookieName = "form_session";
export const lifetime = 7 * 86400;
const attempts = new Map<string, { count: number; until: number }>();
function limit(action: string, key: string, max: number) {
  const name = action + digest(key);
  const now = Date.now();
  if (attempts.size >= 5000)
    for (const [key, a] of attempts) if (a.until <= now) attempts.delete(key);
  const saved = attempts.get(name);
  const a =
    saved && saved.until > now ? saved : { count: 0, until: now + 600000 };
  if (++a.count > max || (!saved && attempts.size >= 5000))
    fail(
      429,
      "TOO_MANY_REQUESTS",
      "Bạn đã thử nhiều lần. Vui lòng thử lại sau 10 phút.",
    );
  attempts.set(name, a);
}
export function authorize(user: Account | null, ...roles: UserRole[]) {
  if (!user) return fail(401, "AUTH_REQUIRED", "Vui lòng đăng nhập.");
  if (roles.length && !roles.includes(user.role)) forbidden();
  return user;
}
const badReset = () =>
  invalid("Liên kết đặt lại mật khẩu đã hết hạn hoặc không hợp lệ.");
const badLogin = () =>
  fail(
    401,
    "INVALID_LOGIN",
    "Email hoặc mật khẩu không đúng hoặc tài khoản đã bị khóa.",
  );

export class AuthService {
  constructor(private db: PrismaClient) {}
  async current(raw?: string) {
    if (!raw) return null;
    const session = await this.db.session.findFirst({
      where: {
        tokenHash: digest(raw),
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "ACTIVE" },
      },
      select: { user: { select } },
    });
    return session?.user ?? null;
  }
  async register(body: unknown) {
    const input = registration.parse(body);
    limit("register", input.email, 5);
    const { password, ...data } = input;
    return this.db.user.create({
      data: {
        ...data,
        role: "CUSTOMER",
        passwordHash: await passwordHash(password),
      },
      select,
    });
  }
  async login(body: unknown) {
    const input = z
      .strictObject({ email, password: z.string().min(1).max(128) })
      .parse(body);
    limit("login", input.email, 12);
    const user = await this.db.user.findUnique({
      where: { email: input.email },
    });
    if (!user || user.status !== "ACTIVE") {
      await passwordHash(input.password);
      return badLogin();
    }
    if (!(await verify(user.passwordHash, input.password).catch(() => false)))
      return badLogin();
    const raw = token();
    return this.db.$transaction(async (tx) => {
      // Khóa tài khoản trong lúc cấp phiên để tránh đăng nhập bằng mật khẩu vừa bị thay.
      await tx.$queryRaw`SELECT id FROM users WHERE id=${user.id}::uuid FOR UPDATE`;
      const account = await tx.user.findFirst({
        where: {
          id: user.id,
          passwordHash: user.passwordHash,
          status: "ACTIVE",
        },
        select,
      });
      if (!account) return badLogin();
      await tx.session.create({
        data: {
          userId: user.id,
          tokenHash: digest(raw),
          expiresAt: new Date(Date.now() + lifetime * 1000),
        },
      });
      return { raw, account };
    });
  }
  async refresh(raw: string) {
    const next = token();
    const { count } = await this.db.session.updateMany({
      where: {
        tokenHash: digest(raw),
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "ACTIVE" },
      },
      data: {
        tokenHash: digest(next),
        expiresAt: new Date(Date.now() + lifetime * 1000),
      },
    });
    if (!count) fail(401, "AUTH_REQUIRED", "Phiên đã hết hạn.");
    return next;
  }
  async logout(raw: string) {
    await this.db.session.updateMany({
      where: { tokenHash: digest(raw), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  update(user: Account, body: unknown) {
    return this.db.user.update({
      where: { id: user.id, status: "ACTIVE" },
      data: profile.partial().parse(body),
      select,
    });
  }
  async forgot(body: unknown) {
    const input = z.strictObject({ email }).parse(body);
    limit("forgot", input.email, 3);
    const mail = mailSettings();
    const user = await this.db.user.findFirst({
      where: { email: input.email, status: "ACTIVE" },
      select: { id: true },
    });
    if (user) {
      const raw = token();
      const reset = await this.db.passwordReset.create({
        data: {
          userId: user.id,
          tokenHash: digest(raw),
          expiresAt: new Date(Date.now() + 900000),
        },
      });
      try {
        await mail.send(
          input.email,
          "Mở liên kết dưới đây trong 15 phút để đặt lại mật khẩu FORM. Nếu bạn không yêu cầu, hãy bỏ qua thư này.\n" +
            mail.origin +
            "/reset-password#token=" +
            raw,
        );
      } catch {
        await this.db.passwordReset.delete({ where: { id: reset.id } });
        console.error("Không gửi được thư đặt lại mật khẩu.");
      }
    }
    return {
      message:
        "Nếu tài khoản hợp lệ, bạn sẽ nhận được thư hướng dẫn đặt lại mật khẩu.",
    };
  }
  async reset(body: unknown) {
    const input = z
      .strictObject({ token: z.string().regex(/^[a-f0-9]{64}$/), password })
      .parse(body);
    const tokenHash = digest(input.token);
    const match = await this.db.passwordReset.findFirst({
      where: {
        tokenHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: "ACTIVE" },
      },
    });
    if (!match) return badReset();
    const encoded = await passwordHash(input.password);
    const userId = match.userId;
    await this.db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM users WHERE id=${userId}::uuid FOR UPDATE`;
      const now = new Date();
      const valid = { userId, usedAt: null, expiresAt: { gt: now } };
      const { count } = await tx.passwordReset.updateMany({
        where: { ...valid, tokenHash },
        data: { usedAt: now },
      });
      if (!count) badReset();
      await tx.passwordReset.updateMany({
        where: valid,
        data: { usedAt: now },
      });
      await tx.user.update({
        where: { id: userId, status: "ACTIVE" },
        data: { passwordHash: encoded },
      });
      await tx.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    });
    return { message: "Đã đặt lại mật khẩu. Hãy đăng nhập lại." };
  }
}

// Chỉ dùng từ lệnh nội bộ, không mở API tự đổi quyền hoặc trạng thái.
export function disableAccount(db: PrismaClient, address: string) {
  const normalized = email.parse(address);
  return db.$transaction(async (tx) => {
    const { id } = await tx.user.update({
      where: { email: normalized },
      data: { status: "DISABLED" },
      select: { id: true },
    });
    const now = new Date();
    await tx.session.updateMany({
      where: { userId: id, revokedAt: null },
      data: { revokedAt: now },
    });
    await tx.passwordReset.updateMany({
      where: { userId: id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
  });
}
