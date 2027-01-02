import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { MDXComponents } from "mdx/types";
import { codeToHtml } from "shiki";
import { CopyButton } from "@/components/copy-button";
import { Screen } from "@/components/screen";
import { StateGlyph, type StateKind } from "@/components/state-glyph";
import { MoodBoard } from "./mood-board";
import { ProcessMap } from "./process-map";

function Anchor({ href = "", children, ...props }: ComponentProps<"a">) {
  if (href.startsWith("/docs") || href.startsWith("#")) {
    return (
      <Link href={href} className="link" {...props}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className="link" {...props}>
      {children}
    </a>
  );
}

const heading = (Tag: "h2" | "h3") =>
  function Heading({ id, children }: { id?: string; children?: ReactNode }) {
    return (
      <Tag id={id}>
        <a href={`#${id}`}>{children}</a>
      </Tag>
    );
  };

async function CodeBlock({ children }: { children?: ReactNode }) {
  const props = (children as { props?: { className?: string; children?: string } } | undefined)?.props;
  const code = String(props?.children ?? "").replace(/\n$/, "");
  const lang = /language-(\w+)/.exec(props?.className ?? "")?.[1] ?? "text";
  const html = await codeToHtml(code, {
    lang,
    themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
    defaultColor: false,
  });
  return (
    <div className="codeblock" data-lang={lang}>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <CopyButton text={code} />
    </div>
  );
}

function Note({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="note">
      {title ? <strong>{title}</strong> : null}
      {children}
    </aside>
  );
}

function Shot({ name, alt, children }: { name: string; alt: string; children?: ReactNode }) {
  return (
    <figure className="shot">
      <Screen name={name} alt={alt} />
      {children ? <figcaption>{children}</figcaption> : null}
    </figure>
  );
}

/** Screens of the phone, side by side: `<Phones shots={[["phone-home", "What it shows"]]} />`. */
function Phones({ shots, children }: { shots: [name: string, alt: string][]; children?: ReactNode }) {
  return (
    <figure className="phones">
      <div>
        {shots.map(([name, alt]) => (
          <span key={name}>
            <Screen name={name} alt={alt} shape="phone" />
          </span>
        ))}
      </div>
      {children ? <figcaption>{children}</figcaption> : null}
    </figure>
  );
}

/** Keys as the app shows them: `<Keys of="mod K" />`. `mod` is ⌘ on macOS and Ctrl elsewhere. */
function Keys({ of }: { of: string }) {
  const names: Record<string, string> = { mod: "⌘ / Ctrl", shift: "Shift", alt: "Alt", ctrl: "Ctrl", enter: "Enter", esc: "Esc", tab: "Tab", up: "↑", down: "↓" };
  return (
    <span className="inline-flex gap-1 whitespace-nowrap">
      {of.split(" ").map((key) => (
        <kbd key={key} className="kbd">
          {names[key] ?? key}
        </kbd>
      ))}
    </span>
  );
}

function State({ kind, hue, children }: { kind: StateKind; hue?: number; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium">
      <StateGlyph kind={kind} hue={hue} />
      {children}
    </span>
  );
}

export const mdxComponents: MDXComponents = {
  a: Anchor,
  h2: heading("h2"),
  h3: heading("h3"),
  pre: CodeBlock,
  table: (props: ComponentProps<"table">) => (
    <div className="doc-table" tabIndex={0} role="group" aria-label="Table">
      <table {...props} />
    </div>
  ),
  Note,
  Shot,
  Phones,
  Keys,
  State,
  MoodBoard,
  ProcessMap,
};
