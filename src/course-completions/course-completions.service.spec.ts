import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { CourseCompletionsService } from './course-completions.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('CourseCompletionsService', () => {
  let service: CourseCompletionsService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    lesson: { findMany: vi.fn() },
    lessonCompletion: { count: vi.fn() },
    courseCompletion: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseCompletionsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CourseCompletionsService>(
      CourseCompletionsService,
    );
  });

  it('returns completion status for the signed-in student', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    prisma.courseCompletion.findUnique.mockResolvedValue({
      completedAt: new Date('2026-12-12T12:00:00Z'),
    });
    prisma.lessonCompletion.count.mockResolvedValue(2);

    await expect(
      service.getStatus('course-1', 'student-1'),
    ).resolves.toEqual({
      isCompleted: true,
      completedAt: new Date('2026-12-12T12:00:00Z'),
      completedCount: 2,
      totalCount: 2,
      percentage: 100,
    });

    expect(prisma.lessonCompletion.count).toHaveBeenCalledWith({
      where: {
        userId: 'student-1',
        lessonId: { in: ['lesson-1', 'lesson-2'] },
      },
    });
  });

  it('prevents a student from accessing another course enrollment', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.getStatus('course-1', 'student-1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.lesson.findMany).not.toHaveBeenCalled();
  });

  it('creates course completion after all published lessons are complete', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    prisma.lessonCompletion.count.mockResolvedValue(2);
    prisma.courseCompletion.upsert.mockResolvedValue({
      completedAt: new Date('2026-12-12T12:00:00Z'),
    });

    await expect(
      service.sync('course-1', 'student-1'),
    ).resolves.toMatchObject({
      isCompleted: true,
      completedCount: 2,
      totalCount: 2,
      percentage: 100,
    });

    expect(prisma.courseCompletion.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_courseId: {
            userId: 'student-1',
            courseId: 'course-1',
          },
        },
      }),
    );
  });

  it('removes stale course completion when lessons are incomplete', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    prisma.lessonCompletion.count.mockResolvedValue(1);

    await expect(
      service.sync('course-1', 'student-1'),
    ).resolves.toMatchObject({
      isCompleted: false,
      completedCount: 1,
      totalCount: 2,
      percentage: 50,
    });

    expect(prisma.courseCompletion.deleteMany).toHaveBeenCalledWith({
      where: {
        userId: 'student-1',
        courseId: 'course-1',
      },
    });
  });
});
