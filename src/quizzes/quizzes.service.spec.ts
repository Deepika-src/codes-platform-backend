import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { QuizzesService } from './quizzes.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('QuizzesService', () => {
  let service: QuizzesService;
  const prisma = {
    course: { findUnique: vi.fn() },
    enrollment: { findFirst: vi.fn() },
    quiz: {
      create: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
    quizQuestion: { create: vi.fn() },
    quizAttempt: {
      create: vi.fn(),
      findMany: vi.fn(),
    },
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuizzesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<QuizzesService>(QuizzesService);
  });

  it('prevents a student from accessing an unenrolled course quiz', async () => {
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
    expect(prisma.quiz.findMany).not.toHaveBeenCalled();
  });

  it('hides correct-option flags from a student quiz', async () => {
    prisma.quiz.findUnique.mockResolvedValue({
      id: 'quiz-1',
      courseId: 'course-1',
      isPublished: true,
      questions: [
        {
          id: 'question-1',
          options: [
            {
              id: 'option-1',
              text: 'Answer',
              isCorrect: true,
            },
          ],
        },
      ],
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });

    const quiz = await service.findOne(
      'quiz-1',
      'student-1',
      'STUDENT',
    );

    expect(quiz.questions[0].options[0]).not.toHaveProperty(
      'isCorrect',
    );
  });

  it('rejects answers that do not belong to their question', async () => {
    prisma.quiz.findUnique.mockResolvedValue({
      id: 'quiz-1',
      courseId: 'course-1',
      isPublished: true,
      passingScore: 70,
      questions: [
        {
          id: 'question-1',
          points: 1,
          options: [
            {
              id: 'option-1',
              isCorrect: true,
            },
          ],
        },
      ],
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });

    await expect(
      service.submitAttempt('quiz-1', 'student-1', {
        answers: [
          {
            questionId: 'question-1',
            optionId: 'option-2',
          },
        ],
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.quizAttempt.create).not.toHaveBeenCalled();
  });

  it('scores and stores a valid attempt for the signed-in student', async () => {
    prisma.quiz.findUnique.mockResolvedValue({
      id: 'quiz-1',
      courseId: 'course-1',
      isPublished: true,
      passingScore: 70,
      questions: [
        {
          id: 'question-1',
          points: 1,
          options: [
            {
              id: 'option-1',
              isCorrect: true,
            },
            {
              id: 'option-2',
              isCorrect: false,
            },
          ],
        },
      ],
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.quizAttempt.create.mockResolvedValue({
      id: 'attempt-1',
      score: 100,
      passed: true,
    });

    await service.submitAttempt('quiz-1', 'student-1', {
      answers: [
        {
          questionId: 'question-1',
          optionId: 'option-1',
        },
      ],
    });

    expect(prisma.quizAttempt.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'student-1',
          quizId: 'quiz-1',
          score: 100,
          passed: true,
        }),
      }),
    );
  });

  it('queries attempts only for the signed-in student', async () => {
    prisma.quiz.findUnique.mockResolvedValue({
      id: 'quiz-1',
      courseId: 'course-1',
      isPublished: true,
    });
    prisma.course.findUnique.mockResolvedValue({
      id: 'course-1',
      isPublished: true,
    });
    prisma.enrollment.findFirst.mockResolvedValue({ id: 'enrollment-1' });
    prisma.quizAttempt.findMany.mockResolvedValue([]);

    await service.findAttempts('quiz-1', 'student-1');

    expect(prisma.quizAttempt.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: 'student-1',
          quizId: 'quiz-1',
        },
      }),
    );
  });
});
