import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsString, MaxLength, Min, IsDate, IsOptional, IsEnum } from 'class-validator';
import { SubWorkflowValueType } from '../entities/sub-workflow-tracking-case-file.entity';

export class CreateSubWorkflowStatusDto {
  @ApiProperty({ description: 'ID del expediente (CaseFile)', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  caseFileId: number;

  @ApiProperty({ description: 'ID de la tabla de sub-workflow', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  trackingTableId: number;

  @ApiProperty({ description: 'ID del header de sub-workflow', example: 1 })
  @Transform(({ value }) => parseInt(value, 10))
  @IsInt()
  @Min(1)
  trackingHeaderId: number;

  @ApiProperty({ description: 'Fecha del tracking', example: '2024-01-15T00:00:00.000Z', required: false })
  @Transform(({ value }) => value ? new Date(value) : undefined)
  @Type(() => Date)
  @IsDate()
  @IsOptional()
  trackingDate?: Date;

  @ApiProperty({ description: 'Comentarios opcionales', example: 'Comentario sobre el seguimiento', required: false })
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    return value;
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  comments?: string;

  @ApiProperty({ description: 'Tipo de valor (fecha o texto)', enum: SubWorkflowValueType, required: false })
  @IsOptional()
  @IsEnum(SubWorkflowValueType)
  valueType?: SubWorkflowValueType;

  @ApiProperty({ description: 'Valor textual cuando valueType = TEXT', required: false })
  @Transform(({ value }) => {
    if (value === '' || value === null || value === undefined) {
      return undefined;
    }
    return value;
  })
  @IsOptional()
  @IsString()
  valueText?: string;

  @ApiProperty({ description: 'Id del registro a actualizar (opcional)', required: false })
  @Transform(({ value }) => value ? parseInt(value, 10) : undefined)
  @IsOptional()
  @IsInt()
  trackingRecordId?: number;
}


