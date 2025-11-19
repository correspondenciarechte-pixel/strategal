import { IsOptional, IsString, ValidateNested, IsDate, IsNumber, IsArray } from 'class-validator';
import { Type } from 'class-transformer'; // <-- Importar Type
import { CreateClientDto } from '../../client/dto/create-client.dto';

export class CreateCaseFileDto {

  @IsString()
  caseNumber: string;

  @IsOptional()
  @IsString()
  courtroom?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  currentStage?: string;

  @IsOptional()
  @IsString()
  caseStatus?: string;

  @IsOptional()
  @IsString()
  statusColor?: string;

  @IsOptional()
  @IsString()
  filingDate?: Date;

  @IsOptional()
  @IsString()
  lastUpdateDate?: Date;

  @IsOptional()
  @IsString()
  observations?: string;

  @IsOptional()
  clientId?: number;

  @IsOptional()
  @IsNumber({}, { each: true })
  @IsArray()
  userId?: number[];

  @IsOptional()
  @IsNumber()
  subjectId?: number;

  @IsOptional()
  @IsNumber()
  authorityId?: number;

  @IsOptional()
  @IsNumber()
  roomId?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => CreateClientDto)
  newClient?: CreateClientDto;
}

