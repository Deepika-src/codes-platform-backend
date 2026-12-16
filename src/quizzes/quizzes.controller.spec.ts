import { Test, TestingModule } from '@nestjs/testing';
import { QuizzesController } from './quizzes.controller.js';
import { QuizzesService } from './quizzes.service.js';

describe('QuizzesController', () => {
  let controller: QuizzesController;
  const service = {
    findByCourse: vi.fn(),
    findOne: vi.fn(),
    submitAttempt: vi.fn(),
    findAttempts: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuizzesController],
      providers: [{ provide: QuizzesService, useValue: service }],
    }).compile();

    controller = module.get<QuizzesController>(QuizzesController);
  });

  it('uses the signed-in student id for quiz access', async () => {
    service.findOne.mockResolvedValue({ id: 'quiz-1' });

    await controller.findOne('quiz-1', {
      id: 'student-1',
      role: 'STUDENT',
    });

    expect(service.findOne).toHaveBeenCalledWith(
      'quiz-1',
      'student-1',
      'STUDENT',
    );
  });

  it('uses the signed-in student id for attempt submission', async () => {
    service.submitAttempt.mockResolvedValue({ id: 'attempt-1' });

    await controller.submitAttempt(
      'quiz-1',
      { id: 'student-1' },
      {
        answers: [
          {
            questionId: 'question-1',
            optionId: 'option-1',
          },
        ],
      },
    );

    expect(service.submitAttempt).toHaveBeenCalledWith(
      'quiz-1',
      'student-1',
      {
        answers: [
          {
            questionId: 'question-1',
            optionId: 'option-1',
          },
        ],
      },
    );
  });
});
