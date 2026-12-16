CREATE TABLE "CourseCertificate" (
    "id" UUID NOT NULL,
    "certificateCode" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseCertificate_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CourseCertificate_certificateCode_key"
ON "CourseCertificate"("certificateCode");

CREATE UNIQUE INDEX "CourseCertificate_userId_courseId_key"
ON "CourseCertificate"("userId", "courseId");

CREATE INDEX "CourseCertificate_courseId_idx"
ON "CourseCertificate"("courseId");

ALTER TABLE "CourseCertificate"
ADD CONSTRAINT "CourseCertificate_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CourseCertificate"
ADD CONSTRAINT "CourseCertificate_courseId_fkey"
FOREIGN KEY ("courseId") REFERENCES "Course"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
