"use client";

import { useRouter } from "next/navigation";
import { BlogMdxEditor } from "@/components/admin/BlogMdxEditor";

export function EditBlogClient({ post, canPublish }: { post: any; canPublish: boolean }) {
  const router = useRouter();

  const handleSave = async (data: any, isPublish: boolean) => {
    const res = await fetch("/api/v1/cms/blogs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, id: post.id, publish: isPublish }),
    });

    if (res.ok) {
      router.push(`/admin/blogs/${data.showOnWebsiteBlog ? "website" : "college"}`);
    } else {
      const json = await res.json();
      throw new Error(json.error || "Failed to update article");
    }
  };

  return (
    <BlogMdxEditor
      initialData={{
        ...post,
        faqsJson: post.faqsJson || [],
        metaTitle: post.metaTitle || undefined,
        metaDescription: post.metaDescription || undefined,
        featuredImageUrl: post.featuredImageUrl || undefined,
        tldrSummary: post.tldrSummary || [],
        keyTakeaways: post.keyTakeaways || [],
        relatedCollegeSlug: post.relatedCollege?.slug,
        tags: post.tags || [],
        liveUpdatesJson: post.liveUpdatesJson || [],
      }}
      canPublish={canPublish}
      onSave={handleSave}
    />
  );
}
