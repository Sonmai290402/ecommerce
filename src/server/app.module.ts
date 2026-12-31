import "server-only";
import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { CatalogService } from "./catalog";
import { createDatabase } from "./database";

import { AuthService } from "./auth";
import { AdminService } from "./admin";
import { CartService } from "./cart";
import { OrderService } from "./orders";
const DATABASE = Symbol("database");
const runtime = globalThis as typeof globalThis & {
  yoloDatabase?: ReturnType<typeof createDatabase>;
};

@Module({
  providers: [
    {
      provide: DATABASE,
      useFactory: () => (runtime.yoloDatabase ??= createDatabase()),
    },
    {
      provide: OrderService,
      inject: [DATABASE],
      useFactory: (db: ReturnType<typeof createDatabase>) =>
        new OrderService(db),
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
    orders: app.get(OrderService),
    cart: app.get(CartService),
  };
}

// Dùng chung pool, giữ service theo module để lỗi API và RSC có cùng lớp với nơi bắt lỗi.
let services: ReturnType<typeof bootstrap> | undefined;
export function getServices() {
  return (services ??= bootstrap().catch((error) => {
    services = undefined;
    throw error;
  }));
}
export async function getCatalog() {
  return (await getServices()).catalog;
}
