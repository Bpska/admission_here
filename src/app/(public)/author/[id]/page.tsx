import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { constructSeoMetadata } from "@/lib/seo/metadata";
import { JsonLdScript } from "@/components/seo/JsonLdScript";
import { staffDisplayName } from "@/lib/staff-display";
import { canonicalBlogHref } from "@/lib/blog-destination";
import { User, Calendar, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) {
    return constructSeoMetadata({ title: "Author Not Found", description: "", noIndex: true });
  }
  const author = await db.user.findUnique({
    where: { id },
    select: { name: true, designation: true, bio: true },
  });
  if (!author) {
    return constructSeoMetadata({ title: "Author Not Found", description: "", noIndex: true });
  }
  return constructSeoMetadata({
    title: `${staffDisplayName(author)} — Author Profile`,
    description:
      author.bio?.slice(0, 155) ||
      `Read verified college guides, cutoffs, and admission news written by ${author.name}.`,
    canonicalPath: `/author/${id}`,
  });
}

export default async function AuthorProfilePage({ params }: Props) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const author = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      designation: true,
      bio: true,
      expertise: true,
      profileUrl: true,
      blogPosts: {
        where: { status: "PUBLISHED" },
        orderBy: { publishedAt: "desc" },
        select: {
          id: true,
          slug: true,
          title: true,
          category: true,
          metaDescription: true,
          showOnWebsiteBlog: true,
          contentMdx: true,
          relatedCollegeId: true,
          publishedAt: true,
          createdAt: true,
        },
        take: 40,
      },
    },
  });

  if (!author) notFound();

  const articles = await Promise.all(
    author.blogPosts.map(async (p) => ({
      ...p,
      href: (await canonicalBlogHref(p)) || `/blog/${p.slug}`,
    })),
  );

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://admissionhere.in";
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: author.name,
    ...(author.designation ? { jobTitle: author.designation } : {}),
    ...(author.bio ? { description: author.bio } : {}),
    url: `${baseUrl}/author/${author.id}`,
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <JsonLdScript data={personSchema} />

      <section className="rounded-2xl border bg-card p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <User className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              {author.name}
            </h1>
            {author.designation && (
              <p className="text-sm font-semibold text-primary">{author.designation}</p>
            )}
            {author.bio && (
              <p className="text-sm text-muted-foreground leading-relaxed pt-1">
                {author.bio}
              </p>
            )}
          </div>
        </div>

        {author.expertise.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {author.expertise.map((topic) => (
              <span
                key={topic}
                className="rounded-full border bg-muted/40 px-3 py-1 text-xs font-semibold"
              >
                {topic}
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-foreground">
          Published Articles ({articles.length})
        </h2>
        {articles.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
            No published articles yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {articles.map((article) => (
              <Link
                key={article.id}
                href={article.href}
                className="group rounded-xl border bg-card p-5 hover:border-primary/50 transition-all flex items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <span className="text-[11px] font-bold uppercase text-primary">
                    {article.category.replace(/_/g, " ")}
                  </span>
                  <h3 className="font-bold text-base text-foreground group-hover:text-primary">
                    {article.title}
                  </h3>
                  {article.metaDescription && (
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {article.metaDescription}
                    </p>
                  )}
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1 pt-1">
                    <Calendar className="h-3 w-3" />
                    {new Date(article.publishedAt || article.createdAt).toLocaleDateString(
                      "en-IN",
                      { day: "numeric", month: "short", year: "numeric" },
                    )}
                  </p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
