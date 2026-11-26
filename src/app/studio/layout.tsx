import type { Metadata } from "next";
import Header from "@/components/Header";

export const metadata: Metadata = { title: "Writer Studio", robots: { index: false, follow: false } };

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
