"use client";

import { useState } from "react";
import {
  Building2,
  ShieldCheck,
  GraduationCap,
  Landmark,
  Cpu,
  Wrench,
  Rocket,
  Briefcase,
  Microscope,
  Globe2,
  BadgeIndianRupee,
  Users,
  HeartHandshake,
  ClipboardCheck,
  Layers,
  CheckCircle2,
  ExternalLink,
  FileText,
  Sparkles,
  Award,
} from "lucide-react";
import type { CollegeItemContent } from "@/lib/college-sections-map";
import { isCollegeItemFilled } from "@/lib/college-sections-map";

export interface PublicCollegeItem {
  id: string;
  key: string;
  title: string;
  order: number;
  type: string;
  content: CollegeItemContent | unknown;
  isVisible?: boolean;
}

export interface PublicCollegeSection {
  id: string;
  key: string;
  title: string;
  icon: string;
  order: number;
  items: PublicCollegeItem[];
  isVisible?: boolean;
}

const ICON_MAP: Record<string, any> = {
  Building2,
  ShieldCheck,
  GraduationCap,
  Landmark,
  Cpu,
  Wrench,
  Rocket,
  Briefcase,
  Microscope,
  Globe2,
  BadgeIndianRupee,
  Users,
  HeartHandshake,
  ClipboardCheck,
  Layers,
  Award,
  Sparkles,
};

function SectionIcon({ name, className = "w-4 h-4" }: { name: string; className?: string }) {
  const Icon = ICON_MAP[name] || Layers;
  return <Icon className={className} />;
}

export function CollegeItemBlockRenderer({ content }: { content: CollegeItemContent }) {
  return (
    <div className="space-y-4">
      {/* 1. Paragraph */}
      {content.paragraph && (
        <div
          className="prose prose-slate dark:prose-invert max-w-none text-xs sm:text-sm text-foreground/85 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: content.paragraph }}
        />
      )}

      {/* 2. Highlights (Stat boxes) */}
      {Array.isArray(content.highlights) && content.highlights.length > 0 && (
        <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 gap-3">
          {content.highlights.map((h, i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200/70 dark:border-blue-900/40"
            >
              <span className="text-[11px] font-semibold text-muted-foreground block">
                {h.label}
              </span>
              <span className="font-extrabold text-[#1a3068] dark:text-blue-300 text-sm sm:text-base mt-0.5 block">
                {h.value}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 3. List */}
      {Array.isArray(content.list) && content.list.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
          {content.list.map((li, i) => (
            <li key={i} className="flex items-start gap-2 text-foreground/90">
              <CheckCircle2 className="w-4 h-4 text-[#1F8040] shrink-0 mt-0.5" />
              <span>{li.text}</span>
            </li>
          ))}
        </ul>
      )}

      {/* 4. Key-Value pairs */}
      {Array.isArray(content.keyValue) && content.keyValue.length > 0 && (
        <div className="divide-y rounded-xl border bg-muted/20 overflow-hidden">
          {content.keyValue.map((kv, i) => (
            <div
              key={i}
              className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-4 px-4 py-2.5 text-xs sm:text-sm"
            >
              <span className="font-semibold text-muted-foreground">{kv.label}</span>
              <span className="sm:col-span-2 font-bold text-foreground">{kv.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* 5. Cards */}
      {Array.isArray(content.cards) && content.cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {content.cards.map((card, i) => (
            <div
              key={i}
              className="rounded-xl border bg-background p-4 shadow-2xs flex flex-col justify-between gap-2.5 hover:border-primary/40 transition-colors"
            >
              {card.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-32 object-cover rounded-lg border bg-muted/30"
                />
              )}
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-foreground">{card.title}</h4>
                {card.description && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {card.description}
                  </p>
                )}
              </div>
              {card.link && (
                <a
                  href={card.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline pt-1"
                >
                  <span>Learn more</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 6. Table */}
      {content.table && content.table.columns.length > 0 && content.table.rows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b font-bold text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                {content.table.columns.map((col, idx) => (
                  <th key={idx} className="px-4 py-2.5 whitespace-nowrap">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y text-foreground">
              {content.table.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/20">
                  {content.table!.columns.map((_, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 whitespace-nowrap">
                      {row[cIdx] || "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* 7. Media */}
      {Array.isArray(content.media) && content.media.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {content.media.map((m, i) => (
            <figure key={i} className="rounded-xl border overflow-hidden bg-muted/20">
              {m.kind === "video" ? (
                <a
                  href={m.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center h-36 text-xs font-bold text-primary hover:underline p-4"
                >
                  Watch Video ↗
                </a>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.url}
                  alt={m.caption || "Campus media"}
                  className="w-full h-36 object-cover"
                />
              )}
              {m.caption && (
                <figcaption className="px-3 py-2 text-[11px] text-muted-foreground">
                  {m.caption}
                </figcaption>
              )}
            </figure>
          ))}
        </div>
      )}

      {/* 8. Document Links */}
      {Array.isArray(content.documentLinks) && content.documentLinks.length > 0 && (
        <div className="flex flex-wrap gap-2.5">
          {content.documentLinks.map((doc, i) => (
            <a
              key={i}
              href={doc.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border bg-muted/30 hover:bg-accent px-3.5 py-2 text-xs font-bold text-foreground transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-primary" />
              <span>{doc.label}</span>
              <ExternalLink className="w-3 h-3 text-muted-foreground" />
            </a>
          ))}
        </div>
      )}

      {/* 9. FAQs */}
      {Array.isArray(content.faqs) && content.faqs.length > 0 && (
        <div className="divide-y rounded-xl border bg-muted/15">
          {content.faqs.map((faq, i) => (
            <details key={i} className="p-3.5 text-xs sm:text-sm group">
              <summary className="font-bold text-foreground cursor-pointer list-none flex items-center justify-between gap-2">
                <span>{faq.question}</span>
                <span className="text-primary text-xs">+</span>
              </summary>
              <p className="mt-2 text-muted-foreground leading-relaxed">{faq.answer}</p>
            </details>
          ))}
        </div>
      )}

      {/* 10. Call-to-Action */}
      {content.cta && content.cta.label && content.cta.url && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-4 flex flex-wrap items-center justify-between gap-3">
          {content.cta.note && <p className="text-xs font-medium text-foreground">{content.cta.note}</p>}
          <a
            href={content.cta.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1a3068] px-4 py-2 text-xs font-bold text-white hover:bg-[#152754]"
          >
            <span>{content.cta.label}</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      {/* Source & Verification */}
      {(content.source || content.lastVerifiedAt) && (
        <p className="text-[11px] text-muted-foreground pt-1">
          {content.source && <span>Source: <strong>{content.source}</strong></span>}
          {content.source && content.lastVerifiedAt && <span> · </span>}
          {content.lastVerifiedAt && <span>Verified: {content.lastVerifiedAt}</span>}
        </p>
      )}
    </div>
  );
}

export function CollegeDynamicSections({ sections }: { sections: PublicCollegeSection[] }) {
  const visibleSections = sections
    .filter((sec) => sec.isVisible !== false)
    .map((sec) => ({
      ...sec,
      items: sec.items.filter(
        (item) => item.isVisible !== false && isCollegeItemFilled(item.content)
      ),
    }))
    .filter((sec) => sec.items.length > 0);

  const [activeKey, setActiveKey] = useState<string>(visibleSections[0]?.key || "");

  if (visibleSections.length === 0) return null;

  // Pull top Key Highlights strip from any `highlights` items
  const topHighlights: Array<{ label: string; value: string }> = [];
  for (const sec of visibleSections) {
    for (const item of sec.items) {
      const c = item.content as CollegeItemContent;
      if (Array.isArray(c.highlights)) {
        for (const h of c.highlights) {
          if (topHighlights.length < 6) topHighlights.push({ label: h.label, value: h.value });
        }
      }
    }
  }

  return (
    <div className="space-y-6">
      {/* Key Highlights Strip */}
      {topHighlights.length > 0 && (
        <section className="rounded-2xl border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#1a3068]">
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Key Highlights</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {topHighlights.map((h, i) => (
              <div key={i} className="rounded-xl border bg-muted/30 p-3">
                <span className="text-[11px] text-muted-foreground block truncate">{h.label}</span>
                <span className="text-sm font-black text-foreground mt-0.5 block truncate">
                  {h.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sticky Section Navigation Chips */}
      <nav
        aria-label="College information sections"
        className="sticky top-16 z-20 rounded-2xl border bg-background/95 backdrop-blur p-2.5 shadow-xs overflow-x-auto"
      >
        <div className="flex items-center gap-1.5 min-w-max">
          {visibleSections.map((sec) => (
            <a
              key={sec.id}
              href={`#section-${sec.key}`}
              onClick={() => setActiveKey(sec.key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                activeKey === sec.key
                  ? "bg-[#1a3068] text-white"
                  : "bg-muted/40 text-foreground hover:bg-muted"
              }`}
            >
              <SectionIcon name={sec.icon} className="w-3.5 h-3.5" />
              <span>{sec.title}</span>
            </a>
          ))}
        </div>
      </nav>

      {/* Rendered Sections */}
      <div className="space-y-6">
        {visibleSections.map((sec) => (
          <section
            key={sec.id}
            id={`section-${sec.key}`}
            className="scroll-mt-32 rounded-2xl border bg-card p-6 sm:p-7 shadow-xs space-y-5"
          >
            <div className="flex items-center justify-between gap-3 border-b pb-3">
              <h2 className="text-base sm:text-lg font-extrabold text-foreground flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-[#1a3068] border border-blue-100">
                  <SectionIcon name={sec.icon} className="w-4 h-4" />
                </span>
                <span>{sec.title}</span>
              </h2>
              <span className="text-[11px] font-semibold text-muted-foreground">
                {sec.items.length} topic{sec.items.length === 1 ? "" : "s"}
              </span>
            </div>

            <div className="space-y-6">
              {sec.items.map((item) => (
                <div key={item.id} className="space-y-2.5">
                  <h3 className="text-sm sm:text-base font-bold text-foreground">
                    {item.title}
                  </h3>
                  <CollegeItemBlockRenderer content={(item.content || {}) as CollegeItemContent} />
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
