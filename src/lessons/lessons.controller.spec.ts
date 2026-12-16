import { Test, TestingModule } from '@nestjs/testing';
import { LessonsController } from './lessons.controller.js';
import { LessonsService } from './lessons.service.js';

describe('LessonsController', () => {
  let controller: LessonsController;
  const lessonsService = {
    getProgress: vi.fn(),
    updateCompletion: vi.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LessonsController],
      providers: [{ provide: LessonsService, useValue: lessonsService }],
    }).compile();

    controller = module.get<LessonsController>(LessonsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('uses the signed-in student id for progress', async () => {
    lessonsService.getProgress.mockResolvedValue({ completedCount: 0 });

    await controller.getProgress('course-1', { id: 'student-1' });

    expect(lessonsService.getProgress).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });

  it('uses the signed-in student id for completion updates', async () => {
    lessonsService.updateCompletion.mockResolvedValue({ completedCount: 1 });

    await controller.updateCompletion(
      'lesson-1',
      { id: 'student-1' },
      { completed: true },
    );

    expect(lessonsService.updateCompletion).toHaveBeenCalledWith(
      'lesson-1',
      'student-1',
      true,
    );
  });
});
