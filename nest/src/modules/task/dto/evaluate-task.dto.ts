// src/tasks/dto/evaluate-task.dto.ts

import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class EvaluateTaskDto {
  @IsInt()
  @Min(1)
  statusTaskId: number;

  @IsString()
  @IsOptional()
  comments?: string;
}