CREATE TABLE "CourseCompletion" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "courseId" UUID NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseCompletion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CourseCompletion_userId_courseId_key"
ON "CourseCompletion"("userId", "courseId");

CREATE INDEX "CourseCompletion_courseId_idx"
ON "CourseCompletion"("courseId");

ALTER TABLE "CourseCompletion"
ADD CONSTRAINT "CourseCompletion_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CourseCompletion"
ADD CONSTRAINT "CourseCompletion_courseId_fkey"
FOREIGN KEY ("courseId") REFERENCES "Course"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
