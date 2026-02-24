import { IsString, IsOptional, IsEnum, IsDateString, IsArray, ValidateNested, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type, Transform } from 'class-transformer';

export class InstructionDto {
  @ApiProperty({ description: 'Instruction title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Instruction description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Instruction order' })
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  order: number;
}

export enum TaskStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled'
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent'
}

export class CreateTaskDto {
  @ApiProperty({ description: 'Task title' })
  @IsString()
  title: string;

  @ApiProperty({ description: 'Task description', required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: TaskStatus, description: 'Task status', required: false, default: TaskStatus.PENDING })
  @IsOptional()
  @IsEnum(TaskStatus)
  status?: TaskStatus;

  @ApiProperty({ description: 'Priority ID', required: false })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  priorityId?: number;

  @ApiProperty({ description: 'Due date for the task', required: false })
  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @ApiProperty({ description: 'User ID to assign the task to', required: false })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  assignedToId?: number;

  @ApiProperty({ description: 'Policies and procedures content', required: false })
  @IsOptional()
  @IsString()
  politicasProcedimientos?: string;

  @ApiProperty({ description: 'Instructions array', type: [InstructionDto], required: false })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InstructionDto)
  instructions?: InstructionDto[];

  @ApiProperty({ description: 'Support documents files', required: false })
  @IsOptional()
  documentosApoyo?: Express.Multer.File[];

  @ApiProperty({ description: 'Support documents observations (per file order)', required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => Array.isArray(value) ? value : (value !== undefined ? [value] : []))
  @IsString({ each: true })
  documentosApoyoObservations?: string[];

  @ApiProperty({ description: 'User ID who assigned the task', required: true })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  assignedById?: number;

  @ApiProperty({ description: 'Template ID used to create the task', required: false })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  templateId?: number;

}

export class CreateMultipleTasksDto {
  @ApiProperty({ description: 'Case file ID to create tasks for' })
  @IsNumber()
  caseFileId: number;

  @ApiProperty({ description: 'Array of tasks to create', type: [CreateTaskDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateTaskDto)
  tasks: CreateTaskDto[];
}
