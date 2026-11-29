ALTER TABLE "College" ADD COLUMN IF NOT EXISTS "tagline" TEXT;

CREATE TABLE IF NOT EXISTS "CollegeSection" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL,
  "key" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "icon" TEXT NOT NULL DEFAULT 'Layers',
  "order" INTEGER NOT NULL DEFAULT 0,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeSection_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CollegeSection_collegeId_fkey" FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "CollegeSection_collegeId_key_key" ON "CollegeSection"("collegeId", "key");
CREATE INDEX IF NOT EXISTS "CollegeSection_collegeId_order_idx" ON "CollegeSection"("collegeId", "order");

CREATE TABLE IF NOT EXISTS "CollegeItem" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "sectionId" UUID NOT NULL,
  "key" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "order" INTEGER NOT NULL DEFAULT 0,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "type" TEXT NOT NULL DEFAULT 'paragraph',
  "content" JSONB NOT NULL DEFAULT '{}'::jsonb,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeItem_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "CollegeItem_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "CollegeSection"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "CollegeItem_sectionId_key_key" ON "CollegeItem"("sectionId", "key");
CREATE INDEX IF NOT EXISTS "CollegeItem_sectionId_order_idx" ON "CollegeItem"("sectionId", "order");
