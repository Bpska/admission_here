CREATE TABLE IF NOT EXISTS "HeroSlide" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "uploaderId" UUID,
  "sortOrder" INTEGER NOT NULL DEFAULT 1,
  "title" VARCHAR(160),
  "mimeType" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "data" BYTEA NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HeroSlide_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "HeroSlide_isActive_sortOrder_idx" ON "HeroSlide"("isActive", "sortOrder");

CREATE TABLE IF NOT EXISTS "HeroSliderConfig" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "intervalSeconds" INTEGER NOT NULL DEFAULT 5,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "HeroSliderConfig_pkey" PRIMARY KEY ("id")
);

INSERT INTO "HeroSliderConfig" ("id", "intervalSeconds")
VALUES ('default', 5)
ON CONFLICT ("id") DO NOTHING;
