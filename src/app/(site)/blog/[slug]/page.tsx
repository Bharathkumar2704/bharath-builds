import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EntryPage from "@/components/EntryPage";
import { getEntries, getEntry } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  const list = getEntries("blog").map((e) => ({ slug: e.slug }));
  return list.length ? list : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const e = getEntry("blog", slug);
  if (!e) return {};
  return { title: e.title, description: e.summary, openGraph: { title: e.title, description: e.summary, type: "article", images: e.cover ? [e.cover] : undefined } };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = getEntry("blog", slug);
  if (!entry) notFound();
  return <EntryPage entry={entry} />;
}
