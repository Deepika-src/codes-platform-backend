import { IsBoolean } from 'class-validator';

export class UpdateLessonCompletionDto {
  @IsBoolean()
  completed: boolean;
}
