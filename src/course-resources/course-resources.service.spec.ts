import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException } from '@nestjs/common';
import { CourseResourcesService } from './course-resources.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CourseResourceStorageService } from './course-resource-storage.service.js';

describe('CourseResourcesService', () => {
  let service: CourseResourcesService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    courseResource: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };
  const storage = {
    upload: vi.fn(),
    delete: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseResourcesService,
        { provide: PrismaService, useValue: prisma },
        {
          provide: CourseResourceStorageService,
          useValue: storage,
        },
      ],
    }).compile();

    service = module.get<CourseResourcesService>(CourseResourcesService);
  });

  it('returns only published resources to an enrolled student', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.courseResource.findMany.mockResolvedValue([
      { id: 'resource-1', isPublished: true },
    ]);

    await service.findByCourse(
      'course-1',
      'student-1',
      'STUDENT',
    );

    expect(prisma.courseResource.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          courseId: 'course-1',
          isPublished: true,
        },
      }),
    );
  });

  it('prevents a student from accessing resources in an unenrolled course', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue(null);

    await expect(
      service.findByCourse(
        'course-1',
        'student-1',
        'STUDENT',
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.courseResource.findMany).not.toHaveBeenCalled();
  });

  it('creates a resource with uploaded file metadata', async () => {
    prisma.course.findUnique.mockResolvedValue({ id: 'course-1' });
    storage.upload.mockResolvedValue({
      fileUrl: 'https://example.test/resource',
      storageKey: 'course-resources/resource',
      sizeBytes: 12,
    });
    prisma.courseResource.create.mockResolvedValue({
      id: 'resource-1',
      title: 'Workbook',
    });

    await service.create(
      {
        courseId: 'course-1',
        title: 'Workbook',
        isPublished: true,
      },
      {
        buffer: Buffer.from('resource'),
        originalname: 'workbook.pdf',
        mimetype: 'application/pdf',
      } as Express.Multer.File,
    );

    expect(prisma.courseResource.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          courseId: 'course-1',
          title: 'Workbook',
          fileName: 'workbook.pdf',
          mimeType: 'application/pdf',
          sizeBytes: 12,
          storageKey: 'course-resources/resource',
        }),
      }),
    );
  });
});
