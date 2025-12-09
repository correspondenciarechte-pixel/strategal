import { IsOptional, IsString, ValidateNested, IsDate, IsNumber, IsArray, IsBoolean } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { CreateClientDto } from '../../client/dto/create-client.dto';

export class CreateCaseFileDto {

  @IsOptional()
  @IsString()
  caseNumber?: string;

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

  @IsOptional()
  @IsBoolean()
  @Transform(({ value }) => value === 'true' || value === true || value === '1')
  isDirectAppeal?: boolean | null;

  @IsOptional()
  @IsString()
  sourceCaseNumber?: string;

    @IsOptional()
    @Transform(({ value }) => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    })
  @IsBoolean()
  isLandlord?: boolean;
}

