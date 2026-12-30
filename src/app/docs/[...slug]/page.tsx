import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { mdxComponents } from "@/components/docs/mdx";
import { OnThisPage } from "@/components/docs/on-this-page";
import { Mascot } from "@/koda/mascots/Mascot";
import { liveHref, repoFile } from "@/koda/site";
import { agent } from "@/koda/team";
import { loadDoc, loadMeta } from "@/lib/docs/load";
import { allPages, neighbours, sectionOf } from "@/lib/docs/nav";
import { shareCard } from "@/lib/docs/share";

type Props = { params: Promise<{ slug: string[] }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return allPages.map((page) => ({ slug: page.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = (await params).slug.join("/");
  if (!sectionOf(slug)) return {};
  const { title, summary } = await loadMeta(slug);
  return {
    title,
    description: summary,
    alternates: { canonical: `/docs/${slug}` },
    ...shareCard(`${title} | Koda docs`, summary, `/docs/${slug}`),
  };
}

export default async function DocPage({ params }: Props) {
  const slug = (await params).slug.join("/");
  const section = sectionOf(slug);
  if (!section) notFound();
  const { meta, headings, Content } = await loadDoc(slug);
  const host = agent(section.host);
  const { previous, next } = neighbours(slug);

  return (
    <div className="doc">
      <article className="doc-body">
        <header className="doc-head">
          <h1>{meta.title}</h1>
          <div className="doc-host">
            <Mascot spec={host.spec} mood="speaking" size={104} />
            <p>
              <span className="sr-only">{host.name} says: </span>
              {meta.summary}
            </p>
          </div>
          {meta.today || meta.live ? (
            <div className="doc-today">
              {meta.today ? (
                <dl>
                  {meta.today.browser ? (
                    <div>
                      <dt>In the browser</dt>
                      <dd>{meta.today.browser}</dd>
                    </div>
                  ) : null}
                  {meta.today.desktop ? (
                    <div>
                      <dt>On the desktop</dt>
                      <dd>{meta.today.desktop}</dd>
                    </div>
                  ) : null}
                </dl>
              ) : null}
              {meta.live ? (
                <a className="btn btn-sm btn-quiet" href={liveHref(meta.live)} target="_blank" rel="noopener">
                  Open the screen
                  <ArrowUpRight className="size-4" aria-hidden />
                </a>
              ) : null}
            </div>
          ) : null}
        </header>

        <div className="prose">
          <Content components={mdxComponents} />
        </div>

        {meta.source ? (
          <p className="doc-source">
            Based on{" "}
            <a className="link" href={repoFile(meta.source)}>
              {meta.source}
            </a>{" "}
            in the Koda repository.
          </p>
        ) : null}

        <nav className="doc-next" aria-label="Previous and next page">
          {previous ? (
            <Link href={`/docs/${previous.slug}`}>
              <ArrowLeft className="size-4" aria-hidden />
              {previous.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/docs/${next.slug}`} rel="next">
              {next.title}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          ) : null}
        </nav>
      </article>
      <OnThisPage headings={headings} />
    </div>
  );
}
