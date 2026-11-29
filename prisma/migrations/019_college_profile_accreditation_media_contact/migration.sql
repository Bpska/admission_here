ALTER TABLE "College"
  ADD COLUMN IF NOT EXISTS "previousName" TEXT,
  ADD COLUMN IF NOT EXISTS "institutionType" TEXT,
  ADD COLUMN IF NOT EXISTS "autonomousStatus" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "universityStatus" TEXT,
  ADD COLUMN IF NOT EXISTS "mobileCoverUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "introVideoUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "youtubeUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "virtualTourUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "tour360Url" TEXT,
  ADD COLUMN IF NOT EXISTS "country" TEXT NOT NULL DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS "district" TEXT,
  ADD COLUMN IF NOT EXISTS "locality" TEXT,
  ADD COLUMN IF NOT EXISTS "googleMapsUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "founderName" TEXT,
  ADD COLUMN IF NOT EXISTS "managingTrust" TEXT,
  ADD COLUMN IF NOT EXISTS "principalName" TEXT,
  ADD COLUMN IF NOT EXISTS "totalStudents" INTEGER,
  ADD COLUMN IF NOT EXISTS "totalFaculty" INTEGER,
  ADD COLUMN IF NOT EXISTS "totalDepartments" INTEGER,
  ADD COLUMN IF NOT EXISTS "facultyStudentRatio" TEXT,
  ADD COLUMN IF NOT EXISTS "vision" TEXT,
  ADD COLUMN IF NOT EXISTS "mission" TEXT,
  ADD COLUMN IF NOT EXISTS "highlights" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "altPhone" TEXT,
  ADD COLUMN IF NOT EXISTS "whatsappNumber" TEXT,
  ADD COLUMN IF NOT EXISTS "generalEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "placementContact" TEXT,
  ADD COLUMN IF NOT EXISTS "socialLinksJson" JSONB;

CREATE TABLE IF NOT EXISTS "CollegeAccreditation" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "body" TEXT NOT NULL,
  "grade" TEXT,
  "score" TEXT,
  "cycle" TEXT,
  "year" INTEGER,
  "validUntil" TIMESTAMP(3),
  "certificateUrl" TEXT,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeAccreditation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeAccreditation_collegeId_idx" ON "CollegeAccreditation"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeApproval" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "authority" TEXT NOT NULL,
  "approvalType" TEXT,
  "approvalNumber" TEXT,
  "applicableTo" TEXT,
  "approvalYear" INTEGER,
  "validUntil" TIMESTAMP(3),
  "documentUrl" TEXT,
  "verificationUrl" TEXT,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeApproval_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeApproval_collegeId_idx" ON "CollegeApproval"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeMedia" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "category" TEXT NOT NULL DEFAULT 'Campus',
  "url" TEXT NOT NULL,
  "title" TEXT,
  "caption" TEXT,
  "altText" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeMedia_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeMedia_collegeId_category_order_idx" ON "CollegeMedia"("collegeId", "category", "order");

CREATE TABLE IF NOT EXISTS "CollegeContact" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "department" TEXT NOT NULL,
  "contactName" TEXT,
  "phone" TEXT,
  "email" TEXT,
  "whatsapp" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeContact_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeContact_collegeId_order_idx" ON "CollegeContact"("collegeId", "order");

CREATE TABLE IF NOT EXISTS "CollegeSlugRedirect" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "oldSlug" TEXT NOT NULL UNIQUE,
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeSlugRedirect_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeSlugRedirect_collegeId_idx" ON "CollegeSlugRedirect"("collegeId");
