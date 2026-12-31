import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import type { TestContext } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { createDatabase } from "../src/server/database";

async function freePort() {
  const s = createServer();
  await new Promise<void>((resolve, reject) =>
    s.once("error", reject).listen(0, "127.0.0.1", resolve),
  );
  const address = s.address();
  assert.ok(address && typeof address === "object");
  await new Promise<void>((resolve) => s.close(() => resolve()));
  return address.port;
}

export async function startStore(t: TestContext, shippingFeeVnd = "30000") {
  const url = process.env.TEST_DATABASE_URL;
  assert.ok(
    url &&
      new URL(url).hostname === "127.0.0.1" &&
      new URL(url).pathname.endsWith("_test") &&
      process.env.APP_ENV === "test",
    "Chỉ chạy trên PostgreSQL cục bộ có đuôi _test.",
  );
  const port = await freePort();
  const origin = "http://127.0.0.1:" + port;
  const db = createDatabase(url);
  const server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      windowsHide: true,
      stdio: "inherit",
      env: {
        ...process.env,
        APP_ENV: "test",
        SHIPPING_FEE_VND: shippingFeeVnd,
        APP_URL: origin,
        DATABASE_URL: url,
        DATABASE_URL_UNPOOLED: url,
        DIRECT_URL: url,
      },
    },
  );
  t.after(async () => {
    server.kill();
    await db.$disconnect();
  });
  for (let i = 0; i < 100; i++) {
    assert.equal(server.exitCode, null);
    if (await fetch(origin + "/login").catch(() => false)) break;
    await wait(100);
  }

  const api = origin + "/api/v1/";
  async function request(
    path: string,
    cookie = "",
    input?: unknown,
    method = input === undefined ? "GET" : "POST",
  ) {
    const file = input instanceof FormData;
    return fetch(api + path, {
      method,
      headers: {
        cookie,
        origin,
        ...(!file ? { "Content-Type": "application/json" } : {}),
      },
      body: file ? input : JSON.stringify(input),
    });
  }
  async function call(
    status: number,
    path: string,
    cookie = "",
    input?: unknown,
    method?: string,
  ) {
    const res = await request(path, cookie, input, method);
    assert.equal(res.status, status, path + " HTTP " + res.status);
    return res.json();
  }
  function getCookie(res: Response) {
    const raw = res.headers.get("set-cookie") ?? "";
    assert.equal(res.status, 200);
    assert.ok(/HttpOnly/i.test(raw) && /SameSite=lax/i.test(raw));
    return raw.split(";")[0];
  }

  return { db, origin, api, request, call, getCookie };
}
