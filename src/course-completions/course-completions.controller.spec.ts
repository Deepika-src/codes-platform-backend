import { Test, TestingModule } from '@nestjs/testing';
import { CourseCompletionsController } from './course-completions.controller.js';
import { CourseCompletionsService } from './course-completions.service.js';

describe('CourseCompletionsController', () => {
  let controller: CourseCompletionsController;
  const service = {
    getStatus: vi.fn(),
    sync: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourseCompletionsController],
      providers: [
        { provide: CourseCompletionsService, useValue: service },
      ],
    }).compile();

    controller = module.get<CourseCompletionsController>(
      CourseCompletionsController,
    );
  });

  it('uses the signed-in student id for status', async () => {
    service.getStatus.mockResolvedValue({ isCompleted: false });

    await controller.getStatus('course-1', { id: 'student-1' });

    expect(service.getStatus).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });

  it('uses the signed-in student id for sync', async () => {
    service.sync.mockResolvedValue({ isCompleted: true });

    await controller.sync('course-1', { id: 'student-1' });

    expect(service.sync).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });
});
