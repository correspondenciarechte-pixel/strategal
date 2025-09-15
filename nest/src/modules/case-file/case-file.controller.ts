import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe, Req, UseGuards } from '@nestjs/common';
import { CaseFilesService } from './case-file.service';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { InjectRepository } from '@nestjs/typeorm';

import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@Controller('case-files')
@UseGuards(AuthGuard)
export class CaseFilesController {
  constructor(
    private readonly caseFilesService: CaseFilesService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>, 
  ) {}

  @Post()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear nuevo expediente' })
  @ApiResponse({
    status: 201,
    description: 'Expediente creado exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string', example: 'Expediente creado exitosamente' },
        created: { type: 'boolean', example: true },
        data: {
          type: 'object',
          properties: {
            module: { type: 'string', example: 'TJAJAL' },
            caseNumber: { type: 'string', example: 'EXP-2025-001' },
            courtroom: { type: 'string', nullable: true, example: 'Sala 2' },
            location: { type: 'string', nullable: true, example: 'Ciudad de México' },
            currentStage: { type: 'string', nullable: true, example: 'Audiencia inicial' },
            caseStatus: { type: 'string', example: 'activo' },
            statusColor: { type: 'string', example: 'green' },
            filingDate: { type: 'string', example: '2025-08-27' },
            lastUpdateDate: { type: 'string', example: '2025-08-27' },
            observations: { type: 'string', nullable: true, example: 'Observaciones del caso' },
          }
        }
      }
    }
  })

   async create(
    @Body() data: CreateCaseFileDto,
    @Req() req: any 
  ) {
    const result = await this.caseFilesService.FindOrCreateCasefile(
      data, 
      req.user, 
      this.usersRepository
    );

    return {
      success: true,
      statusCode: 201,
      message: result.created 
        ? 'expediente creado exitosamente' 
        : 'Expediente existente',
      created: result.created,
      data: result.caseFile,
      timestamp: new Date().toISOString()
    };
  }
  @Get()
  findAll(): Promise<CaseFile[]> {
    return this.caseFilesService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<CaseFile> {
    return this.caseFilesService.findOne(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() data: Partial<CaseFile>): Promise<CaseFile> {
    return this.caseFilesService.update(id, data);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.caseFilesService.remove(id);
  }

  @Patch(':id/AssignCaseFile')
  AssignCaseFile(
    @Param('id', ParseIntPipe) id: number,
    @Body('assigneeId', ParseIntPipe) assigneeId: number,
    @Req() req: CustomRequest,
  ): Promise<CaseFile> {
    const assignerId = req.user.id;
    return this.caseFilesService.AssignCaseFile(id, assignerId, assigneeId);
  }
}