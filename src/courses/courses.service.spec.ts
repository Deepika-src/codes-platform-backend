import { Test, TestingModule } from '@nestjs/testing';
import { CoursesService } from './courses.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('CoursesService public course projection', () => {
  let service: CoursesService;
  const prisma = {
    course: {
      findFirst: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
  });

  it('does not select lesson video URLs for public course details', async () => {
    prisma.course.findFirst.mockResolvedValue({
      id: 'course-1',
      lessons: [{ id: 'lesson-1', title: 'Lesson 1' }],
    });

    const course = await service.findPublishedOne('course-1');

    expect(course.lessons[0]).not.toHaveProperty('videoUrl');
    expect(prisma.course.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        include: expect.objectContaining({
          lessons: expect.objectContaining({
            select: {
              id: true,
              title: true,
              description: true,
              duration: true,
              order: true,
            },
          }),
        }),
      }),
    );
  });
});
