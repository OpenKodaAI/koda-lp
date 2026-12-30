import type { Metadata } from "next";

const image = {
  url: "/opengraph-image.png",
  width: 1200,
  height: 630,
  alt: "Koda: one calm window for a whole team of agents. Seven furry agents stand in a row.",
};

/**
 * What a shared docs link shows. A page that sets its own `openGraph` loses the picture the root
 * layout provides, so it is named again here.
 */
export function shareCard(title: string, description: string, url: string): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: { type: "article", locale: "en_US", siteName: "Koda", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
