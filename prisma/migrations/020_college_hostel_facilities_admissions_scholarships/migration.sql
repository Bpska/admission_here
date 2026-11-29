CREATE TABLE IF NOT EXISTS "CollegeHostel" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "hostelType" TEXT NOT NULL DEFAULT 'Boys',
  "location" TEXT,
  "roomType" TEXT,
  "sharingCapacity" INTEGER,
  "totalCapacity" INTEGER,
  "isAc" BOOLEAN NOT NULL DEFAULT false,
  "annualFeeInr" INTEGER,
  "monthlyFeeInr" INTEGER,
  "messFeeInr" INTEGER,
  "securityDepositInr" INTEGER,
  "foodType" TEXT,
  "wifiAvailable" BOOLEAN NOT NULL DEFAULT true,
  "laundryAvailable" BOOLEAN NOT NULL DEFAULT false,
  "description" TEXT,
  "images" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeHostel_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeHostel_collegeId_idx" ON "CollegeHostel"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeFacility" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "category" TEXT NOT NULL DEFAULT 'Campus',
  "icon" TEXT,
  "isAvailable" BOOLEAN NOT NULL DEFAULT true,
  "description" TEXT,
  "images" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "operatingHours" TEXT,
  "capacity" TEXT,
  "additionalCharges" TEXT,
  "order" INTEGER NOT NULL DEFAULT 0,
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "isVisible" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeFacility_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeFacility_collegeId_order_idx" ON "CollegeFacility"("collegeId", "order");

CREATE TABLE IF NOT EXISTS "CollegeAdmission" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "session" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "startDate" TIMESTAMP(3),
  "endDate" TIMESTAMP(3),
  "counsellingDates" TEXT,
  "entranceExam" TEXT,
  "eligibility" TEXT,
  "procedure" TEXT,
  "managementQuota" BOOLEAN NOT NULL DEFAULT false,
  "directAdmission" BOOLEAN NOT NULL DEFAULT false,
  "lateralEntry" BOOLEAN NOT NULL DEFAULT false,
  "requiredDocuments" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "applicationFeeInr" INTEGER,
  "applicationUrl" TEXT,
  "brochureUrl" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeAdmission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeAdmission_collegeId_idx" ON "CollegeAdmission"("collegeId");

CREATE TABLE IF NOT EXISTS "CollegeScholarship" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "collegeId" UUID NOT NULL REFERENCES "College"("id") ON DELETE CASCADE,
  "name" TEXT NOT NULL,
  "scholarshipType" TEXT NOT NULL DEFAULT 'Merit-Based',
  "providerType" TEXT NOT NULL DEFAULT 'Institutional',
  "applicableState" TEXT,
  "applicableCategory" TEXT,
  "applicableCourses" TEXT,
  "eligibility" TEXT,
  "amountInr" INTEGER,
  "feeWaiverPct" DOUBLE PRECISION,
  "deadline" TIMESTAMP(3),
  "applicationUrl" TEXT,
  "description" TEXT,
  "isVerified" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CollegeScholarship_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "CollegeScholarship_collegeId_idx" ON "CollegeScholarship"("collegeId");
