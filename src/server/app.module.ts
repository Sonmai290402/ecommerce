import "server-only";
import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { CatalogService } from "./catalog";
import { createDatabase } from "./database";

import { AuthService } from "./auth";
import { AdminService } from "./admin";
import { CartService } from "./cart";
const DATABASE = Symbol("database");
const runtime = globalThis as typeof globalThis & {
  yoloDatabase?: ReturnType<typeof createDatabase>;
  yoloServices?: ReturnType<typeof bootstrap>;
};

@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: () => (runtime.yoloDatabase ??= createDatabase()),
    },
    {
      provide: CartService,
      inject: [DATABASE],
      useFactory: (db: ReturnType<typeof createDatabase>) =>
        new CartService(db),
    },
    {
      provide: AuthService,
      inject: [DATABASE],
      useFactory: (db: ReturnType<typeof createDatabase>) =>
        new AuthService(db),
    },
    {
      provide: AdminService,
      inject: [DATABASE],
      useFactory: (db: ReturnType<typeof createDatabase>) =>
        new AdminService(db),
    },
    {
      provide: CatalogService,
      inject: [DATABASE],
      useFactory: (db: ReturnType<typeof createDatabase>) =>
        new CatalogService(db),
    },
  ],
})
export class AppModule {}

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    abortOnError: false,
    logger: false,
  });
  return {
    catalog: app.get(CatalogService),
    auth: app.get(AuthService),
    admin: app.get(AdminService),
    cart: app.get(CartService),
  };
}

// Khi Next.js tải lại module, chỉ giữ pool kết nối, không giữ service và schema cũ.
const services: Pick<typeof runtime, "yoloServices"> =
  process.env.NODE_ENV === "development" ? {} : runtime;

export function getServices() {
  return (services.yoloServices ??= bootstrap().catch((error) => {
    delete services.yoloServices;
    throw error;
  }));
}
export async function getCatalog() {
  return (await getServices()).catalog;
}
