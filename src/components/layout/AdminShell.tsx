"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import {
  Box,
  Layers,
  Folder,
  LayoutDashboard,
  LogOut,
  Palette,
  PanelLeft,
  Shirt,
  ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbLink,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Form } from "@/components/forms/Form";
import { cn } from "@/lib/utils";

const links = [
  { path: "overview", title: "Tổng quan", icon: LayoutDashboard },
  { path: "categories", title: "Danh mục", icon: Folder },
  { path: "collections", title: "Bộ sưu tập", icon: Layers },
  { path: "products", title: "Sản phẩm", icon: Shirt },
  { path: "colors", title: "Màu sắc", icon: Palette },
  { path: "inventory", title: "Quản lý kho", icon: Box },
  { path: "orders", title: "Đơn hàng", icon: ShoppingBag },
];

export default function AdminShell({
  name,
  admin,
  children,
}: {
  name: string;
  admin: boolean;
  children: ReactNode;
}) {
  const [section, key] = useSelectedLayoutSegments();
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const editor = section === "products" && key;
  const title = links.find((l) => l.path === section)?.title;
  function menu(small: boolean) {
    return (
      <div className="flex h-full flex-col bg-background">
        <Link
          href="/"
          aria-label="Về cửa hàng YOLO"
          className="flex h-16 shrink-0 items-center gap-2 border-b border-border px-5"
        >
          <span className="text-2xl font-extrabold tracking-tight text-primary">
            {small ? "Y" : "YOLO"}
          </span>
          {!small && (
            <span className="rounded-md border border-border bg-subtle px-2 py-0.5 text-xs font-medium text-muted-foreground">
              Admin
            </span>
          )}
        </Link>
        <nav
          aria-label="Menu quản trị"
          className="flex-1 space-y-1 overflow-y-auto p-3"
        >
          {links
            .filter((l) => admin || l.path === "orders")
            .map(({ path, title, icon: Icon }) => (
              <Link
                href={"/admin/" + path}
                key={path}
                title={title}
                onClick={() => setOpen(false)}
                aria-current={section === path ? "page" : undefined}
                className="flex h-11 items-center gap-3 rounded-lg px-3 font-medium transition-colors hover:bg-subtle aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary"
              >
                <Icon className="size-5 shrink-0" strokeWidth={1.65} />
                <span className={small ? "sr-only" : ""}>{title}</span>
              </Link>
            ))}
        </nav>
        <div className="relative border-t border-border p-3">
          <LogOut
            className="pointer-events-none absolute top-6 left-6 size-5"
            strokeWidth={1.6}
          />
          <Form
            path="auth/logout"
            label="Đăng xuất"
            quiet
            className={cn(
              "grid [&>button]:w-full [&>button]:justify-start [&>button]:border-none [&>button]:pl-11 [&>button]:text-sm [&>button]:font-medium [&>button:hover]:bg-subtle",
              small &&
                "[&>button]:min-w-0 [&>button]:overflow-hidden [&>button]:whitespace-nowrap [&>button]:px-0 [&>button]:text-transparent [&>button:hover]:text-transparent",
            )}
          />
        </div>
      </div>
    );
  }
  return (
    <div className="flex min-h-dvh bg-workspace font-store text-sm text-foreground">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 border-r border-border laptop:block",
          collapsed ? "w-[74px]" : "w-[248px]",
        )}
      >
        {menu(collapsed)}
      </aside>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="top-0 left-0 h-dvh w-72 translate-x-0 translate-y-0 gap-0 rounded-none border-0 bg-background p-0 font-store text-sm text-foreground"
        >
          <DialogTitle className="sr-only">Menu quản trị</DialogTitle>
          {menu(false)}
        </DialogContent>
      </Dialog>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-background px-4 desktop:px-6">
          <Button
            variant="outline"
            size="icon"
            aria-label="Thu gọn hoặc mở rộng menu"
            aria-expanded={!collapsed}
            className="hidden border-border laptop:inline-flex"
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Mở menu"
            className="border-border laptop:hidden"
            onClick={() => setOpen(true)}
          >
            <PanelLeft />
          </Button>
          <Breadcrumb>
            <BreadcrumbList className="gap-1 text-xs sm:gap-1.5 tablet:text-sm">
              <BreadcrumbItem className="hidden xs:block">
                <BreadcrumbLink asChild>
                  <Link href="/admin">YOLO Admin</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden xs:block">
                /
              </BreadcrumbSeparator>
              {editor && (
                <>
                  <BreadcrumbItem>
                    <BreadcrumbLink asChild>
                      <Link href="/admin/products">Sản phẩm</Link>
                    </BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator>/</BreadcrumbSeparator>
                </>
              )}
              <BreadcrumbItem>
                <BreadcrumbPage className="font-medium text-foreground">
                  {editor
                    ? key === "new"
                      ? "Thêm sản phẩm"
                      : "Chỉnh sửa sản phẩm"
                    : section === "products"
                      ? "Quản lý sản phẩm"
                      : title}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto hidden text-right tablet:block">
            <p className="max-w-52 truncate font-medium">{name}</p>
            <p className="text-xs text-muted-foreground">
              {admin ? "Quản trị viên cửa hàng" : "Nhân viên cửa hàng"}
            </p>
          </div>
          <span
            title={name}
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft font-semibold text-primary max-tablet:ml-auto"
          >
            {name
              .trim()
              .split(/\s+/)
              .slice(-2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </span>
        </header>
        <main className="mx-auto max-w-[1600px] p-4 desktop:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
