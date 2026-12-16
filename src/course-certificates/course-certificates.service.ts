import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class CourseCertificatesService {
  constructor(private readonly prisma: PrismaService) {}

  async getStatus(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    return this.prisma.courseCertificate.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      select: {
        id: true,
        certificateCode: true,
        issuedAt: true,
      },
    });
  }

  async issue(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    const completion =
      await this.prisma.courseCompletion.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
        select: {
          completedAt: true,
        },
      });

    if (!completion) {
      throw new ConflictException(
        'Complete all published lessons before issuing a certificate',
      );
    }

    const lessons = await this.prisma.lesson.findMany({
      where: {
        courseId,
        isPublished: true,
      },
      select: { id: true },
    });
    const completedCount =
      lessons.length === 0
        ? 0
        : await this.prisma.lessonCompletion.count({
            where: {
              userId,
              lessonId: {
                in: lessons.map((lesson) => lesson.id),
              },
            },
          });

    if (
      lessons.length === 0 ||
      completedCount !== lessons.length
    ) {
      throw new ConflictException(
        'Complete all published lessons before issuing a certificate',
      );
    }

    return this.prisma.courseCertificate.upsert({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      create: {
        userId,
        courseId,
        certificateCode: this.generateCertificateCode(),
      },
      update: {},
      select: {
        id: true,
        certificateCode: true,
        issuedAt: true,
      },
    });
  }

  async getDownloadHtml(courseId: string, userId: string) {
    await this.ensureStudentCanAccessCourse(courseId, userId);

    const certificate =
      await this.prisma.courseCertificate.findUnique({
        where: {
          userId_courseId: {
            userId,
            courseId,
          },
        },
        include: {
          course: {
            select: { title: true },
          },
          user: {
            select: { name: true },
          },
        },
      });

    if (!certificate) {
      throw new NotFoundException('Course certificate not found');
    }

    const studentName = this.escapeHtml(certificate.user.name);
    const courseTitle = this.escapeHtml(certificate.course.title);
    const code = this.escapeHtml(certificate.certificateCode);
    const issuedAt = certificate.issuedAt.toISOString().slice(0, 10);

    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${courseTitle} Certificate</title>
  <style>
    body { font-family: Arial, sans-serif; background: #eef2ff; margin: 0; padding: 40px; color: #0d1c42; }
    .certificate { max-width: 900px; margin: auto; background: white; border: 12px solid #22396f; padding: 64px; text-align: center; box-sizing: border-box; }
    h1 { font-size: 42px; margin-bottom: 48px; }
    .name { font-size: 32px; font-weight: bold; border-bottom: 2px solid #22396f; display: inline-block; padding: 0 24px 8px; }
    .course { font-size: 26px; font-weight: bold; margin-top: 24px; }
    .meta { margin-top: 48px; color: #475569; }
  </style>
</head>
<body>
  <main class="certificate">
    <h1>Certificate of Course Completion</h1>
    <p>This certifies that</p>
    <p class="name">${studentName}</p>
    <p>has successfully completed</p>
    <p class="course">${courseTitle}</p>
    <p class="meta">Issued ${issuedAt}<br>Certificate code: ${code}</p>
  </main>
</body>
</html>`;
  }

  private generateCertificateCode() {
    return `CP-${randomBytes(8).toString('hex').toUpperCase()}`;
  }

  private escapeHtml(value: string) {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  private async ensureStudentCanAccessCourse(
    courseId: string,
    userId: string,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        isPublished: true,
      },
    });

    if (!course || !course.isPublished) {
      throw new NotFoundException('Published course not found');
    }

    const enrollment = await this.prisma.enrollment.findFirst({
      where: {
        userId,
        courseId,
        status: {
          in: ['ACTIVE', 'COMPLETED'],
        },
      },
      select: { id: true },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }
  }
}
