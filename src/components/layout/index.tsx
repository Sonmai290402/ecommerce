import type { ReactNode } from "react";
import { BasketProvider } from "@/components/providers/BasketProvider";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { AnnouncementBar } from "./AnnoucementBar";

export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <BasketProvider>
      <AnnouncementBar />
      <Header />
      <main className="@container flex-1 pb-11 tablet:pb-18">
        <div className="mx-auto w-[calc(100%-2rem)] max-w-7xl pt-5 tablet:pt-8">
          {children}
        </div>
      </main>
      <Footer />
    </BasketProvider>
  );
}
