import { Test, TestingModule } from '@nestjs/testing';
import { CourseResourcesController } from './course-resources.controller.js';
import { CourseResourcesService } from './course-resources.service.js';

describe('CourseResourcesController', () => {
  let controller: CourseResourcesController;
  const service = {
    findByCourse: vi.fn(),
    getDownload: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourseResourcesController],
      providers: [
        { provide: CourseResourcesService, useValue: service },
      ],
    }).compile();

    controller = module.get<CourseResourcesController>(
      CourseResourcesController,
    );
  });

  it('uses the signed-in student id for resource access', async () => {
    service.findByCourse.mockResolvedValue([]);

    await controller.findByCourse('course-1', {
      id: 'student-1',
      role: 'STUDENT',
    });

    expect(service.findByCourse).toHaveBeenCalledWith(
      'course-1',
      'student-1',
      'STUDENT',
    );
  });

  it('uses the signed-in student id for download access', async () => {
    service.getDownload.mockResolvedValue({
      fileUrl: 'https://example.test/resource',
    });

    await controller.getDownload('resource-1', {
      id: 'student-1',
    });

    expect(service.getDownload).toHaveBeenCalledWith(
      'resource-1',
      'student-1',
    );
  });
});
