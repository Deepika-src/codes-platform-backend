import { Test, TestingModule } from '@nestjs/testing';
import {
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CourseReviewsService } from './course-reviews.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('CourseReviewsService', () => {
  let service: CourseReviewsService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    courseReview: {
      findMany: vi.fn(),
      aggregate: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseReviewsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CourseReviewsService>(CourseReviewsService);
  });

  it('returns public review summary and list', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.courseReview.findMany.mockResolvedValue([
      {
        id: 'review-1',
        rating: 5,
        comment: 'Excellent',
        user: { name: 'Student' },
      },
    ]);
    prisma.courseReview.aggregate.mockResolvedValue({
      _avg: { rating: 5 },
      _count: { id: 1 },
    });

    await expect(
      service.findPublic('course-1'),
    ).resolves.toMatchObject({
      averageRating: 5,
      reviewCount: 1,
    });
  });

  it('prevents an unenrolled student from creating a review', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.create('student-1', {
        courseId: 'course-1',
        rating: 5,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.courseReview.create).not.toHaveBeenCalled();
  });

  it('prevents a student from updating another student review', async () => {
    prisma.courseReview.findUnique.mockResolvedValue({
      id: 'review-1',
      userId: 'student-2',
    });

    await expect(
      service.update('review-1', 'student-1', {
        rating: 4,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.courseReview.update).not.toHaveBeenCalled();
  });

  it('uses the signed-in student id for own review lookup', async () => {
    prisma.courseReview.findUnique.mockResolvedValue(null);

    await service.findMyReview('course-1', 'student-1');

    expect(prisma.courseReview.findUnique).toHaveBeenCalledWith({
      where: {
        userId_courseId: {
          userId: 'student-1',
          courseId: 'course-1',
        },
      },
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });
});
