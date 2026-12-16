import { Test, TestingModule } from '@nestjs/testing';
import { CourseCertificatesController } from './course-certificates.controller.js';
import { CourseCertificatesService } from './course-certificates.service.js';

describe('CourseCertificatesController', () => {
  let controller: CourseCertificatesController;
  const service = {
    getStatus: vi.fn(),
    issue: vi.fn(),
    getDownloadHtml: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CourseCertificatesController],
      providers: [
        { provide: CourseCertificatesService, useValue: service },
      ],
    }).compile();

    controller = module.get<CourseCertificatesController>(
      CourseCertificatesController,
    );
  });

  it('uses the signed-in student id for status', async () => {
    service.getStatus.mockResolvedValue(null);

    await controller.getStatus('course-1', { id: 'student-1' });

    expect(service.getStatus).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });

  it('uses the signed-in student id for issuance', async () => {
    service.issue.mockResolvedValue({ certificateCode: 'CP-ABC' });

    await controller.issue('course-1', { id: 'student-1' });

    expect(service.issue).toHaveBeenCalledWith(
      'course-1',
      'student-1',
    );
  });
});
