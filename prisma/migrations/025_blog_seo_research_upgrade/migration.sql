-- Additive non-destructive upgrade for Blog SEO, Keyword Research, Revisions, Topic Clusters, Redirects & Fact Verification

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "bio" TEXT,
  ADD COLUMN IF NOT EXISTS "expertise" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "avatarUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "profileUrl" TEXT;

ALTER TABLE "BlogImage"
  ADD COLUMN IF NOT EXISTS "sha256" VARCHAR(64),
  ADD COLUMN IF NOT EXISTS "altText" TEXT,
  ADD COLUMN IF NOT EXISTS "caption" TEXT,
  ADD COLUMN IF NOT EXISTS "width" INTEGER,
  ADD COLUMN IF NOT EXISTS "height" INTEGER,
  ADD COLUMN IF NOT EXISTS "optimized" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "BlogImage_sha256_idx" ON "BlogImage"("sha256");

CREATE TABLE IF NOT EXISTS "BlogTopicCluster" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "name" TEXT NOT NULL,
  "mainTopic" TEXT NOT NULL,
  "pillarBlogId" UUID,
  "relatedKeywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "futureTopics" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlogTopicCluster_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BlogTopicCluster_name_key" ON "BlogTopicCluster"("name");

ALTER TABLE "BlogPost"
  ADD COLUMN IF NOT EXISTS "articleSummary" TEXT,
  ADD COLUMN IF NOT EXISTS "keyTakeaways" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "tocEnabled" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "featuredImageMetaJson" JSONB,
  ADD COLUMN IF NOT EXISTS "socialMetaJson" JSONB,
  ADD COLUMN IF NOT EXISTS "canonicalUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "noIndex" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "noFollow" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "editorialStatus" TEXT NOT NULL DEFAULT 'DRAFT',
  ADD COLUMN IF NOT EXISTS "contentStrategyJson" JSONB,
  ADD COLUMN IF NOT EXISTS "keywordResearchJson" JSONB,
  ADD COLUMN IF NOT EXISTS "sourcesJson" JSONB,
  ADD COLUMN IF NOT EXISTS "internalLinksJson" JSONB,
  ADD COLUMN IF NOT EXISTS "competitorGapJson" JSONB,
  ADD COLUMN IF NOT EXISTS "seoAuditJson" JSONB,
  ADD COLUMN IF NOT EXISTS "clusterId" UUID,
  ADD COLUMN IF NOT EXISTS "clusterRole" TEXT,
  ADD COLUMN IF NOT EXISTS "contentType" TEXT,
  ADD COLUMN IF NOT EXISTS "reviewFrequency" TEXT,
  ADD COLUMN IF NOT EXISTS "nextReviewAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "assignedReviewer" TEXT,
  ADD COLUMN IF NOT EXISTS "updatePriority" TEXT,
  ADD COLUMN IF NOT EXISTS "updateNotes" TEXT,
  ADD COLUMN IF NOT EXISTS "outdatedFlag" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "reviewedByName" TEXT,
  ADD COLUMN IF NOT EXISTS "reviewerDesignation" TEXT,
  ADD COLUMN IF NOT EXISTS "factCheckedByName" TEXT,
  ADD COLUMN IF NOT EXISTS "lastReviewedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "lastVerifiedAt" TIMESTAMP(3);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BlogPost_clusterId_fkey'
  ) THEN
    ALTER TABLE "BlogPost"
      ADD CONSTRAINT "BlogPost_clusterId_fkey"
      FOREIGN KEY ("clusterId") REFERENCES "BlogTopicCluster"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "BlogPost_clusterId_idx" ON "BlogPost"("clusterId");
CREATE INDEX IF NOT EXISTS "BlogPost_nextReviewAt_idx" ON "BlogPost"("nextReviewAt");

CREATE TABLE IF NOT EXISTS "BlogRevision" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "blogId" UUID NOT NULL,
  "editorId" UUID,
  "editorName" TEXT,
  "title" TEXT NOT NULL,
  "contentMdx" TEXT NOT NULL,
  "metaTitle" TEXT,
  "metaDescription" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlogRevision_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BlogRevision_blogId_fkey'
  ) THEN
    ALTER TABLE "BlogRevision"
      ADD CONSTRAINT "BlogRevision_blogId_fkey"
      FOREIGN KEY ("blogId") REFERENCES "BlogPost"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BlogRevision_editorId_fkey'
  ) THEN
    ALTER TABLE "BlogRevision"
      ADD CONSTRAINT "BlogRevision_editorId_fkey"
      FOREIGN KEY ("editorId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "BlogRevision_blogId_createdAt_idx" ON "BlogRevision"("blogId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "BlogSlugRedirect" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "fromSlug" TEXT NOT NULL,
  "toSlug" TEXT NOT NULL,
  "blogId" UUID NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlogSlugRedirect_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "BlogSlugRedirect_fromSlug_key" ON "BlogSlugRedirect"("fromSlug");
CREATE INDEX IF NOT EXISTS "BlogSlugRedirect_blogId_idx" ON "BlogSlugRedirect"("blogId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BlogSlugRedirect_blogId_fkey'
  ) THEN
    ALTER TABLE "BlogSlugRedirect"
      ADD CONSTRAINT "BlogSlugRedirect_blogId_fkey"
      FOREIGN KEY ("blogId") REFERENCES "BlogPost"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "BlogAiJob" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "blogId" UUID,
  "actorId" UUID NOT NULL,
  "topic" TEXT NOT NULL,
  "mode" TEXT NOT NULL DEFAULT 'advanced',
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "stagesJson" JSONB,
  "resultJson" JSONB,
  "error" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlogAiJob_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BlogAiJob_actorId_createdAt_idx" ON "BlogAiJob"("actorId", "createdAt" DESC);

CREATE TABLE IF NOT EXISTS "BlogFactReport" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "blogId" UUID NOT NULL,
  "details" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BlogFactReport_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "BlogFactReport_blogId_status_idx" ON "BlogFactReport"("blogId", "status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'BlogFactReport_blogId_fkey'
  ) THEN
    ALTER TABLE "BlogFactReport"
      ADD CONSTRAINT "BlogFactReport_blogId_fkey"
      FOREIGN KEY ("blogId") REFERENCES "BlogPost"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
