import type { Metadata } from "next";
import { COPY } from "@/lib/diagnosis/copy";

// Same treatment as /login: not indexed, no canonical, not in the sitemap, not
// linked from any page. No score anywhere in title, description or OG; the OG
// image and text are the site defaults from the root layout.
export const diagnosisMetadata: Metadata = {
  title: COPY.page.title,
  description: COPY.page.description,
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
  alternates: { canonical: null },
};
