import { Suspense } from "react";
import HomeTabs from "@/components/home/HomeTabs";
import { getEntries, toMeta } from "@/lib/content";

export default function HomePage() {
  const blogs = getEntries("blog").map(toMeta);
  const projects = getEntries("project").map(toMeta);
  return (
    <Suspense>
      <HomeTabs blogs={blogs} projects={projects} />
    </Suspense>
  );
}
