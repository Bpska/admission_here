function decodeAttr(val: string): string {
  return val
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function encodeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeHtmlText(val: string): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderRichTableHtml(payloadJson: string): string {
  try {
    const parsed = JSON.parse(decodeAttr(payloadJson)) as {
      title?: string;
      headers?: string[];
      rows?: string[][];
    };
    const headers = Array.isArray(parsed.headers) ? parsed.headers : [];
    const rows = Array.isArray(parsed.rows) ? parsed.rows : [];
    const heading = parsed.title
      ? `<p><strong>${escapeHtmlText(parsed.title)}</strong></p>`
      : "";
    const thead = headers.length
      ? `<thead><tr>${headers.map((h) => `<th scope="col">${escapeHtmlText(h)}</th>`).join("")}</tr></thead>`
      : "";
    const tbody = `<tbody>${rows
      .map(
        (r) =>
          `<tr>${r.map((cell) => `<td>${escapeHtmlText(cell)}</td>`).join("")}</tr>`,
      )
      .join("")}</tbody>`;
    return `${heading}<table>${thead}${tbody}</table>`;
  } catch {
    return "";
  }
}

export function renderCalloutHtml(payloadJson: string): string {
  try {
    const parsed = JSON.parse(decodeAttr(payloadJson)) as {
      kind?: string;
      title?: string;
      body?: string;
      items?: string[];
      url?: string;
      linkLabel?: string;
    };
    const titleHtml = parsed.title
      ? `<h4>${escapeHtmlText(parsed.title)}</h4>`
      : "";
    const bodyHtml = parsed.body ? `<p>${escapeHtmlText(parsed.body)}</p>` : "";
    const listHtml =
      Array.isArray(parsed.items) && parsed.items.length
        ? `<ul>${parsed.items.map((item) => `<li>${escapeHtmlText(item)}</li>`).join("")}</ul>`
        : "";
    const linkHtml =
      parsed.url && /^https?:\/\/|^\//i.test(parsed.url)
        ? `<p><a href="${escapeHtmlText(parsed.url)}">${escapeHtmlText(parsed.linkLabel || parsed.url)}</a></p>`
        : "";
    return `<div data-callout="${escapeHtmlText(parsed.kind || "info")}">${titleHtml}${bodyHtml}${listHtml}${linkHtml}</div>`;
  } catch {
    return "";
  }
}

/** Preserve existing editorial blocks while moving between Markdown and rich text. */
export function normalizeBlogBlocks(content: string) {
  return content.replace(
    /<div\b([^>]*\bdata-blog-block=["'](?:college|tldr|live|rich-table|raw-table|callout)["'][^>]*)>[\s\S]*?<\/div>/gi,
    (_block, attributes: string) => {
      const type = attributes.match(/data-blog-block=["']([^"']+)["']/)?.[1];
      const slug = attributes.match(/data-college-slug=["']([a-z0-9-]+)["']/)?.[1];
      if (type === "college" && slug) return `\n\n<EmbeddedCollegeCTA slug="${slug}" />\n\n`;
      if (type === "tldr") return "\n\n<BlogTldrBox />\n\n";
      if (type === "live") return "\n\n<LiveBlogTicker />\n\n";
      if (type === "rich-table") {
        const encoded = attributes.match(/data-table-json=["']([^"']*)["']/)?.[1] || "";
        return `\n\n${renderRichTableHtml(encoded)}\n\n`;
      }
      if (type === "raw-table") {
        const encoded = attributes.match(/data-table-html=["']([^"']*)["']/)?.[1] || "";
        return `\n\n${decodeAttr(encoded)}\n\n`;
      }
      if (type === "callout") {
        const encoded = attributes.match(/data-callout-json=["']([^"']*)["']/)?.[1] || "";
        return `\n\n${renderCalloutHtml(encoded)}\n\n`;
      }
      return "";
    },
  );
}

export function blogBlocksForEditor(content: string) {
  return content
    .replace(
      /<EmbeddedCollegeCTA\s+slug=["']([a-z0-9-]+)["'][^>]*\/>/g,
      '<div data-blog-block="college" data-college-slug="$1"></div>',
    )
    .replace(/<BlogTldrBox\s*\/>/g, '<div data-blog-block="tldr"></div>')
    .replace(/<LiveBlogTicker\s*\/>/g, '<div data-blog-block="live"></div>')
    .replace(
      /<table\b[^>]*>[\s\S]*?<\/table>/gi,
      (tableHtml) =>
        `<div data-blog-block="raw-table" data-table-html="${encodeAttr(tableHtml)}"></div>`,
    );
}

export function cleanBlogBody(content: string) {
  return normalizeBlogBlocks(content)
    .replace(/<BlogTldrBox\s*\/>/g, "")
    .replace(/<LiveBlogTicker\s*\/>/g, "")
    .replace(/<EmbeddedCollegeCTA[^>]*\/>/g, "")
    .replace(/<p\b[^>]*>\s*Official Reference:\s*<a\b[^>]*>[\s\S]*?<\/a>\s*\.?\s*<\/p>/gi, "")
    .replace(/^\s*Official Reference:\s*\[[^\]]+\]\([^)]+\)\s*\.?\s*$/gim, "");
}

export function blogCollegeSlugs(content: string) {
  return [
    ...new Set(
      Array.from(
        normalizeBlogBlocks(content).matchAll(
          /<EmbeddedCollegeCTA\s+slug=["']([a-z0-9-]+)["'][^>]*\/>/g,
        ),
        (match) => match[1],
      ),
    ),
  ];
}

export function removeBlogCollege(content: string, slug: string) {
  return normalizeBlogBlocks(content).replace(
    /<EmbeddedCollegeCTA\s+slug=["']([a-z0-9-]+)["'][^>]*\/>/g,
    (block, value: string) => (value === slug ? "" : block),
  );
}

export function blogArticleHref(
  post: { slug: string; showOnWebsiteBlog: boolean },
  collegeSlug?: string,
) {
  return !post.showOnWebsiteBlog && collegeSlug
    ? `/college/${collegeSlug}/blogs/${post.slug}`
    : `/blog/${post.slug}`;
}
