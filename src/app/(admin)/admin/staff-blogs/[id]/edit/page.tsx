import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { checkAdminAccess } from "@/lib/auth/staff-guard";
import { auth } from "@/lib/auth/config";
import { canonicalBlogHref } from "@/lib/blog-destination";
import { StaffEditBlogClient } from "./StaffEditBlogClient";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function StaffEditBlogPage({ params }: Props) {
  const { id } = await params;

  const access = await checkAdminAccess("blogs");
  if (!access.allowed) redirect("/admin/staff-blogs");

  const session = await auth();
  const user = session?.user as any;
  const permissions: string[] = user?.permissions || [];

  const post = await db.blogPost.findUnique({
    where: { id },
    include: { relatedCollege: { select: { slug: true } } },
  });
  if (!post) notFound();

  if (!access.isSuperAdmin && post.authorId !== user?.id) {
    redirect("/admin/staff-blogs");
  }

  const canPublish =
    access.isSuperAdmin ||
    permissions.includes("blogs:publish") ||
    permissions.includes("blogs");

  return (
    <StaffEditBlogClient
      post={{
        ...post,
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
        nextReviewAt: post.nextReviewAt ? post.nextReviewAt.toISOString() : null,
        lastReviewedAt: post.lastReviewedAt ? post.lastReviewedAt.toISOString() : null,
        lastVerifiedAt: post.lastVerifiedAt ? post.lastVerifiedAt.toISOString() : null,
        createdAt: post.createdAt.toISOString(),
        updatedAt: post.updatedAt.toISOString(),
        publicPath: await canonicalBlogHref(post),
        faqsJson: (post.faqsJson as { question: string; answer: string }[]) || [],
        metaTitle: post.metaTitle ?? undefined,
        metaDescription: post.metaDescription ?? undefined,
        featuredImageUrl: post.featuredImageUrl ?? undefined,
        relatedCollegeSlug: post.relatedCollege?.slug,
        liveUpdatesJson: (post.liveUpdatesJson as any) || [],
      }}
      canPublish={canPublish}
    />
  );
}
