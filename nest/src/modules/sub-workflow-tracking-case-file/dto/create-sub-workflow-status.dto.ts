import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsNotEmpty, IsString, MaxLength, Min } from 'class-validator';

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

  @ApiProperty({ description: 'Nombre del header', example: 'Signo distintivo' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  headerName: string;

  @ApiProperty({ description: 'Comentarios opcionales', example: 'Comentario sobre el seguimiento', required: false })
  @IsString()
  @MaxLength(255)
  comments?: string;
}


