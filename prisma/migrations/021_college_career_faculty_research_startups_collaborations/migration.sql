CREATE TABLE IF NOT EXISTS "CollegeRecruiter" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "logoUrl" TEXT,
  "industryType" TEXT,
  "jobRoles" TEXT,
  "recruitmentYear" INTEGER,
  "studentsRecruited" INTEGER,
  "packageInr" BIGINT,
  "websiteUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeRecruiter_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeRecruiter_collegeId_idx" ON "CollegeRecruiter"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeInternship" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "companyName" TEXT NOT NULL,
  "internshipType" TEXT,
  "isPaid" BOOLEAN NOT NULL DEFAULT true,
  "duration" TEXT,
  "stipend" TEXT,
  "eligibleCourses" TEXT,
  "academicYear" INTEGER,
  "description" TEXT,
  "documentUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeInternship_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeInternship_collegeId_idx" ON "CollegeInternship"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeFaculty" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "designation" TEXT,
  "department" TEXT,
  "qualification" TEXT,
  "experienceYrs" INTEGER,
  "specialization" TEXT,
  "photoUrl" TEXT,
  "researchInterests" TEXT,
  "profileUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeFaculty_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeFaculty_collegeId_idx" ON "CollegeFaculty"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeResearch" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "title" TEXT NOT NULL,
  "category" TEXT,
  "department" TEXT,
  "year" INTEGER,
  "fundingOrg" TEXT,
  "fundingAmount" TEXT,
  "description" TEXT,
  "documentUrl" TEXT,
  "sourceUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeResearch_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeResearch_collegeId_idx" ON "CollegeResearch"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeStartup" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "logoUrl" TEXT,
  "founderName" TEXT,
  "founderType" TEXT NOT NULL DEFAULT 'Student',
  "category" TEXT,
  "estYear" INTEGER,
  "incubationCentre" TEXT,
  "fundingDetails" TEXT,
  "description" TEXT,
  "websiteUrl" TEXT,
  "achievements" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeStartup_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeStartup_collegeId_idx" ON "CollegeStartup"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeCollaboration" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "organizationName" TEXT NOT NULL,
  "logoUrl" TEXT,
  "collaborationType" TEXT,
  "agreementDate" TIMESTAMP(3),
  "validUntil" TIMESTAMP(3),
  "description" TEXT,
  "studentBenefits" TEXT,
  "mouDocumentUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeCollaboration_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeCollaboration_collegeId_idx" ON "CollegeCollaboration"("collegeId");
