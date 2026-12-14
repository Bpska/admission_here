"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { articleHeadings } from "@/lib/blog-heading-ids";
import { BLOG_IMAGE_PLACEHOLDER } from "@/lib/blog-image-display";
import { cleanBlogBody } from "@/lib/blog-content";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

const schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    "u",
    "mark",
    "figure",
    "figcaption",
    "s",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
  ],
  attributes: {
    ...(defaultSchema.attributes || {}),
    div: [...(defaultSchema.attributes?.div || []), "dataCallout", "data-callout", "className"],
    th: [...(defaultSchema.attributes?.th || []), "scope", "colSpan", "rowSpan"],
    td: [...(defaultSchema.attributes?.td || []), "colSpan", "rowSpan"],
  },
};

export function BlogProse({
  content,
  tocEnabled = true,
}: {
  content: string;
  tocEnabled?: boolean;
}) {
  const scope = useId();
  const headingPlugin = useMemo(() => articleHeadings(scope), [scope]);
  const prose = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<
    { id: string; text: string; nested: boolean }[]
  >([]);

  const cleanContent = useMemo(() => cleanBlogBody(content), [content]);

  useEffect(() => {
    setHeadings(
      Array.from(
        prose.current?.querySelectorAll("h2[id], h3[id]") || [],
        (element) => ({
          id: element.id,
          text: element.textContent?.trim() || "",
          nested: element.tagName === "H3",
        }),
      ).filter((item) => item.text),
    );
  }, [cleanContent]);

  return (
    <div className="min-w-0 space-y-6">
      {tocEnabled && headings.length >= 2 && (
        <nav
          aria-label="Table of contents"
          className="border-l-2 border-primary/40 pl-4 py-1 pb-4 border-b border-border/70"
        >
          <details open>
            <summary className="cursor-pointer text-sm font-extrabold text-foreground">
              In This Article
            </summary>
            <ul className="mt-2.5 space-y-1.5 text-sm">
              {headings.map((heading) => (
                <li key={heading.id} className={heading.nested ? "pl-4" : ""}>
                  <a
                    href={`#${heading.id}`}
                    className="text-primary underline-offset-4 hover:underline"
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        </nav>
      )}
      <div ref={prose} className="blog-prose min-w-0 break-words">
        <Markdown
          remarkPlugins={[remarkGfm]}
          rehypePlugins={[rehypeRaw, [rehypeSanitize, schema], headingPlugin]}
          components={{
            a: ({ node: _node, href, ...props }) => {
              const internal =
                href?.startsWith("#") ||
                (href?.startsWith("/") && !href.startsWith("//"));
              return (
                <a
                  {...props}
                  href={href}
                  target={internal ? undefined : "_blank"}
                  rel={internal ? undefined : "noopener noreferrer"}
                />
              );
            },
            table: ({ node: _node, ...props }) => (
              <div className="my-4 overflow-x-auto rounded-xl border">
                <table {...props} className="w-full border-collapse text-sm" />
              </div>
            ),
            img: ({ node: _node, alt, ...props }) => (
              <img
                {...props}
                alt={alt || "Article illustration"}
                loading="lazy"
                decoding="async"
                onError={(event) => {
                  if (event.currentTarget.dataset.fallback) return;
                  event.currentTarget.dataset.fallback = "true";
                  event.currentTarget.src = BLOG_IMAGE_PLACEHOLDER;
                }}
              />
            ),
          }}
        >
          {cleanContent}
        </Markdown>
      </div>
    </div>
  );
}
