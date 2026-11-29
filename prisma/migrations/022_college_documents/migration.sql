CREATE TABLE IF NOT EXISTS "CollegeDocument" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'Official College Brochure',
  "url" TEXT NOT NULL,
  "academicYear" TEXT,
  "issueDate" TIMESTAMP(3),
  "expiryDate" TIMESTAMP(3),
  "description" TEXT,
  "isPublic" BOOLEAN NOT NULL DEFAULT true,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeDocument_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeDocument_collegeId_isPublic_idx" ON "CollegeDocument"("collegeId", "isPublic");
