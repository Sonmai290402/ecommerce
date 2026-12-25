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

@Module({
  providers: [
    { provide: DATABASE, useFactory: () => createDatabase() },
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

// Next.js có thể đóng gói từng route riêng. Dùng chung context trong một tiến trình.
const runtime = globalThis as typeof globalThis & {
  formServicesV3?: ReturnType<typeof bootstrap>;
};

export function getServices() {
  return (runtime.formServicesV3 ??= bootstrap().catch((error) => {
    delete runtime.formServicesV3;
    throw error;
  }));
}
export async function getCatalog() {
  return (await getServices()).catalog;
}
