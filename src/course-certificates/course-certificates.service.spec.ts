import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { CourseCertificatesService } from './course-certificates.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('CourseCertificatesService', () => {
  let service: CourseCertificatesService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    courseCompletion: { findUnique: vi.fn() },
    lesson: { findMany: vi.fn() },
    lessonCompletion: { count: vi.fn() },
    courseCertificate: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourseCertificatesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<CourseCertificatesService>(
      CourseCertificatesService,
    );
  });

  it('returns only the signed-in student certificate', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.courseCertificate.findUnique.mockResolvedValue({
      id: 'certificate-1',
      certificateCode: 'CP-ABC',
      issuedAt: new Date('2026-12-12T12:00:00Z'),
    });

    await service.getStatus('course-1', 'student-1');

    expect(prisma.courseCertificate.findUnique).toHaveBeenCalledWith({
      where: {
        userId_courseId: {
          userId: 'student-1',
          courseId: 'course-1',
        },
      },
      select: {
        id: true,
        certificateCode: true,
        issuedAt: true,
      },
    });
  });

  it('rejects certificate issuance before course completion', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.courseCompletion.findUnique.mockResolvedValue(null);

    await expect(
      service.issue('course-1', 'student-1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.courseCertificate.upsert).not.toHaveBeenCalled();
  });

  it('issues a certificate after all published lessons are complete', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.courseCompletion.findUnique.mockResolvedValue({
      completedAt: new Date('2026-12-12T12:00:00Z'),
    });
    prisma.lesson.findMany.mockResolvedValue([
      { id: 'lesson-1' },
      { id: 'lesson-2' },
    ]);
    prisma.lessonCompletion.count.mockResolvedValue(2);
    prisma.courseCertificate.upsert.mockResolvedValue({
      id: 'certificate-1',
      certificateCode: 'CP-ABC',
      issuedAt: new Date('2026-12-12T12:00:00Z'),
    });

    await expect(
      service.issue('course-1', 'student-1'),
    ).resolves.toMatchObject({
      certificateCode: 'CP-ABC',
    });

    expect(prisma.courseCertificate.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId_courseId: {
            userId: 'student-1',
            courseId: 'course-1',
          },
        },
        create: expect.objectContaining({
          userId: 'student-1',
          courseId: 'course-1',
          certificateCode: expect.stringMatching(/^CP-[A-F0-9]+$/),
        }),
      }),
    );
  });

  it('escapes student and course names in downloaded HTML', async () => {
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.courseCertificate.findUnique.mockResolvedValue({
      certificateCode: 'CP-ABC',
      issuedAt: new Date('2026-12-12T12:00:00Z'),
      course: { title: '<Course & Skills>' },
      user: { name: 'Student <One>' },
    });

    const html = await service.getDownloadHtml(
      'course-1',
      'student-1',
    );

    expect(html).toContain('&lt;Course &amp; Skills&gt;');
    expect(html).toContain('Student &lt;One&gt;');
  });
});
