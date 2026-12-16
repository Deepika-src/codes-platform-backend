import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service.js';
import { CreateQuizDto } from './dto/create-quiz.dto.js';
import { UpdateQuizDto } from './dto/update-quiz.dto.js';
import { CreateQuizQuestionDto } from './dto/create-quiz-question.dto.js';
import { SubmitQuizAttemptDto } from './dto/submit-quiz-attempt.dto.js';

@Injectable()
export class QuizzesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateQuizDto) {
    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
      select: { id: true },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    return this.prisma.quiz.create({
      data: {
        title: dto.title,
        description: dto.description,
        passingScore: dto.passingScore,
        isPublished: dto.isPublished ?? false,
        courseId: dto.courseId,
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });
  }

  async createQuestion(
    quizId: string,
    dto: CreateQuizQuestionDto,
  ) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      select: { id: true },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    if (!dto.options.some((option) => option.isCorrect)) {
      throw new BadRequestException(
        'A question must include at least one correct option',
      );
    }

    return this.prisma.quizQuestion.create({
      data: {
        quizId,
        text: dto.text,
        points: dto.points,
        order: dto.order,
        options: {
          create: dto.options,
        },
      },
      include: {
        options: true,
      },
    });
  }

  async findByCourse(
    courseId: string,
    userId: string,
    role: string,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      select: {
        id: true,
        isPublished: true,
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (role !== 'ADMIN') {
      await this.ensureStudentCanAccessCourse(courseId, userId);
    }

    return this.prisma.quiz.findMany({
      where: {
        courseId,
        ...(role === 'ADMIN' ? {} : { isPublished: true }),
      },
      select: {
        id: true,
        title: true,
        description: true,
        passingScore: true,
        isPublished: true,
        _count: {
          select: { questions: true },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async findOne(id: string, userId: string, role: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: {
          include: {
            options: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    if (role !== 'ADMIN') {
      if (!quiz.isPublished) {
        throw new NotFoundException('Published quiz not found');
      }
      await this.ensureStudentCanAccessCourse(
        quiz.courseId,
        userId,
      );

      return {
        ...quiz,
        questions: quiz.questions.map((question) => ({
          ...question,
          options: question.options.map(({ isCorrect, ...option }) => option),
        })),
      };
    }

    return quiz;
  }

  async submitAttempt(
    quizId: string,
    userId: string,
    dto: SubmitQuizAttemptDto,
  ) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        questions: {
          include: {
            options: true,
          },
          orderBy: {
            order: 'asc',
          },
        },
      },
    });

    if (!quiz || !quiz.isPublished) {
      throw new NotFoundException('Published quiz not found');
    }

    await this.ensureStudentCanAccessCourse(quiz.courseId, userId);

    const questionIds = new Set(
      quiz.questions.map((question) => question.id),
    );
    const answeredQuestionIds = new Set(
      dto.answers.map((answer) => answer.questionId),
    );

    if (
      dto.answers.length !== quiz.questions.length ||
      answeredQuestionIds.size !== dto.answers.length ||
      dto.answers.some(
        (answer) => !questionIds.has(answer.questionId),
      )
    ) {
      throw new BadRequestException(
        'Submit exactly one answer for every quiz question',
      );
    }

    let earnedPoints = 0;
    let maxPoints = 0;
    const answerRecords: Array<{
      questionId: string;
      optionId: string;
    }> = [];

    for (const question of quiz.questions) {
      maxPoints += question.points;
      const submitted = dto.answers.find(
        (answer) => answer.questionId === question.id,
      );
      const option = question.options.find(
        (candidate) =>
          candidate.id === submitted?.optionId,
      );

      if (!option) {
        throw new BadRequestException(
          'An answer option does not belong to its question',
        );
      }

      answerRecords.push({
        questionId: question.id,
        optionId: option.id,
      });
      if (option.isCorrect) {
        earnedPoints += question.points;
      }
    }

    const score =
      maxPoints === 0
        ? 0
        : Math.round((earnedPoints / maxPoints) * 100);
    const passed = score >= quiz.passingScore;

    return this.prisma.quizAttempt.create({
      data: {
        userId,
        quizId,
        score,
        maxScore: 100,
        passed,
        answers: {
          create: answerRecords,
        },
      },
      include: {
        answers: {
          select: {
            questionId: true,
            optionId: true,
          },
        },
      },
    });
  }

  async findAttempts(quizId: string, userId: string) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      select: {
        id: true,
        courseId: true,
        isPublished: true,
      },
    });

    if (!quiz || !quiz.isPublished) {
      throw new NotFoundException('Published quiz not found');
    }

    await this.ensureStudentCanAccessCourse(quiz.courseId, userId);

    return this.prisma.quizAttempt.findMany({
      where: {
        userId,
        quizId,
      },
      select: {
        id: true,
        score: true,
        maxScore: true,
        passed: true,
        submittedAt: true,
      },
      orderBy: {
        submittedAt: 'desc',
      },
    });
  }

  async update(id: string, dto: UpdateQuizDto) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    return this.prisma.quiz.update({
      where: { id },
      data: dto,
    });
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
      throw new ForbiddenException(
        'You must be enrolled in this course to access its quizzes',
      );
    }
  }
}
