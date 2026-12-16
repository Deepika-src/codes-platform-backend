CREATE TABLE "LessonCompletion" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "lessonId" UUID NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LessonCompletion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "LessonCompletion_userId_lessonId_key"
ON "LessonCompletion"("userId", "lessonId");

CREATE INDEX "LessonCompletion_lessonId_idx"
ON "LessonCompletion"("lessonId");

ALTER TABLE "LessonCompletion"
ADD CONSTRAINT "LessonCompletion_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "LessonCompletion"
ADD CONSTRAINT "LessonCompletion_lessonId_fkey"
FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
