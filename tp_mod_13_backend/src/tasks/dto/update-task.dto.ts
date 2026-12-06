import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import type { TaskPriority } from '../task.interface.js';

export class UpdateTaskDto {
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(['low', 'medium', 'high', 'urgent'])
  priority?: TaskPriority;
}
