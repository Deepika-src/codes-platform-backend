import { Test, TestingModule } from '@nestjs/testing';
import {
  CourseReviewsController,
  PublicCourseReviewsController,
} from './course-reviews.controller.js';
import { CourseReviewsService } from './course-reviews.service.js';

describe('CourseReviewsController', () => {
  const service = {
    create: vi.fn(),
    findMyReview: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    findPublic: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uses the signed-in student id for review creation', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourseReviewsController],
      providers: [
        { provide: CourseReviewsService, useValue: service },
      ],
    }).compile();
    const controller = module.get<CourseReviewsController>(
      CourseReviewsController,
    );
    service.create.mockResolvedValue({ id: 'review-1' });

    await controller.create(
      { id: 'student-1' },
      {
        courseId: 'course-1',
        rating: 5,
      },
    );

    expect(service.create).toHaveBeenCalledWith('student-1', {
      courseId: 'course-1',
      rating: 5,
    });
  });

  it('uses the signed-in student id for own review lookup', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourseReviewsController],
      providers: [
        { provide: CourseReviewsService, useValue: service },
      ],
    }).compile();
    const controller = module.get<CourseReviewsController>(
      CourseReviewsController,
    );
    service.findMyReview.mockResolvedValue(null);

    await controller.findMyReview('course-1', {
      id: 'student-1',
    });

    expect(service.findMyReview).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });

  it('allows public review summary access', async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PublicCourseReviewsController],
      providers: [
        { provide: CourseReviewsService, useValue: service },
      ],
    }).compile();
    const controller =
      module.get<PublicCourseReviewsController>(
        PublicCourseReviewsController,
      );
    service.findPublic.mockResolvedValue({
      averageRating: 4,
      reviewCount: 1,
      reviews: [],
    });

    await controller.findPublic('course-1');

    expect(service.findPublic).toHaveBeenCalledWith('course-1');
  });
});
