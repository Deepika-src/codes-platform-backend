import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { LessonsService } from './lessons.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('LessonsService', () => {
  let service: LessonsService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    lesson: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    lessonCompletion: {
      findMany: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LessonsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<LessonsService>(LessonsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('denies students without an active or completed enrollment', async () => {
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1', isPublished: true });
    prisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.findByCourse('course-1', 'student-1', 'STUDENT'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.lesson.findMany).not.toHaveBeenCalled();
  });

  it('returns only published lessons to enrolled students', async () => {
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1', isPublished: true });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1', videoUrl: 'https://private.example/video' },
    ]);

    const lessons = await service.findByCourse('course-1', 'student-1', 'STUDENT');

    expect(lessons).toHaveLength(1);
    expect(lessons[0].videoUrl).toBe('https://private.example/video');
    expect(prisma.lesson.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { courseId: 'course-1', isPublished: true },
      }),
    );
    expect(prisma.enrollment.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'student-1',
          courseId: 'course-1',
          status: { in: ['ACTIVE', 'COMPLETED'] },
        },
      }),
    );
  });

  it('allows admins to access all lessons without student enrollment', async () => {
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1', isPublished: false });
    prisma.lesson.findMany.mockResolvedValue([]);

    await service.findByCourse('course-1', 'admin-1', 'ADMIN');

    expect(prisma.enrollment.findFirst).not.toHaveBeenCalled();
    expect(prisma.lesson.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { courseId: 'course-1' } }),
    );
  });

  it('returns only the signed-in student’s lesson progress', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    prisma.lessonCompletion.findMany.mockResolvedValue([
      { lessonId: 'lesson-1' },
    ]);

    await expect(
      service.getProgress('course-1', 'student-1'),
    ).resolves.toEqual({
      completedLessonIds: ['lesson-1'],
      completedCount: 1,
      totalCount: 2,
      percentage: 50,
    });

    expect(prisma.lessonCompletion.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'student-1',
          lessonId: { in: ['lesson-1', 'lesson-2'] },
        },
      }),
    );
  });

  it('prevents a student from completing lessons in an unenrolled course', async () => {
    prisma.lesson.findUnique.mockResolvedValue({
      id: 'lesson-1',
      courseId: 'course-1',
      isPublished: true,
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.updateCompletion('lesson-1', 'student-1', true),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.lessonCompletion.upsert).not.toHaveBeenCalled();
  });

  it('marks a published lesson complete for the signed-in student', async () => {
    prisma.lesson.findUnique.mockResolvedValue({
      id: 'lesson-1',
      courseId: 'course-1',
      isPublished: true,
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.lessonCompletion.upsert.mockResolvedValue({});
    prisma.lesson.findMany.mockResolvedValue([{ id: 'lesson-1' }]);
    prisma.lessonCompletion.findMany.mockResolvedValue([
      { lessonId: 'lesson-1' },
    ]);

    await expect(
      service.updateCompletion('lesson-1', 'student-1', true),
    ).resolves.toEqual({
      completedLessonIds: ['lesson-1'],
      completedCount: 1,
      totalCount: 1,
      percentage: 100,
    });

    expect(prisma.lessonCompletion.upsert).toHaveBeenCalledWith({
      where: {
        userId_lessonId: {
          userId: 'student-1',
          lessonId: 'lesson-1',
        },
      },
      create: {
        userId: 'student-1',
        lessonId: 'lesson-1',
      },
      update: {},
    });
  });
});
