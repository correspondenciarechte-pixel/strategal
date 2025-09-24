import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe, Req, UseGuards, UseInterceptors, UploadedFiles, BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CaseFilesService } from './case-file.service';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiConsumes  } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('case-files')
@UseGuards(AuthGuard)
export class CaseFilesController{
  constructor(
    private readonly caseFilesService: CaseFilesService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>, 
  ) {}

  @Post('')
  @Post('CreateCaseFile')
  @UseInterceptors(FilesInterceptor('files'))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear nuevo expediente con archivos' })
  @ApiResponse({
    status: 201,
    description: 'Expediente creado exitosamente',
  })
  async CreateCaseFile(
    @Body() body: any,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: any 
  ) {
    try {
      if (!req.user || !req.user.id) throw new UnauthorizedException('Usuario no autenticado');

      let userId = [];
      try {
        userId = body.userId ? JSON.parse(body.userId) : [];
      } catch (parseError) {
        throw new BadRequestException('Formato inválido para userId');
      }

      let requisitosNames = [];
      let documentosApoyoNames = [];

      try {
        requisitosNames = body.requisitosNames ? JSON.parse(body.requisitosNames) : [];
        documentosApoyoNames = body.documentosApoyoNames ? JSON.parse(body.documentosApoyoNames) : [];

      } catch (parseError) {
      }
      const data: CreateCaseFileDto = {
        module: body.module,
        caseNumber: body.caseNumber,
        currentStage: body.currentStage || '',
        observations: body.observations || '',
        userId: userId
      };

      if (!data.module || !data.caseNumber) throw new BadRequestException('Faltan campos requeridos: module y caseNumber');
      if (!Array.isArray(data.userId) || data.userId.length === 0) throw new BadRequestException('Se debe asignar al menos un usuario');

      const requirementFiles = files?.filter(f => f.originalname.includes('requisito')) || [];
      const supportFiles = files?.filter(f => !f.originalname.includes('requisito')) || [];

      if (!this.usersRepository) throw new Error('Repository de usuarios no disponible');

      const result = await this.caseFilesService.CreateWithDocuments(
        data,
        requirementFiles,
        supportFiles,
        req.user,
        this.usersRepository,
        requisitosNames,  
        documentosApoyoNames
      );


    const response = {
      success: true,
      statusCode: 201,
      message: result.created 
        ? 'Expediente creado exitosamente' 
        : 'Expediente existente actualizado',
      created: result.created,
      data: {
        id: result.caseFile.id,
        caseNumber: result.caseFile.caseNumber,
        module: result.caseFile.module
      },
      timestamp: new Date().toISOString()
    };

    return response;

  } catch (error) {
    
    if (error instanceof BadRequestException || 
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException ||
        error instanceof NotFoundException) {
      throw error;
    }
    
    throw new Error(`Error interno del servidor: ${error.message}`);
  }
}


  @Patch(':id/AssignCaseFile')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Asignar expediente a usuarios',
    description: 'Asigna un expediente específico a uno o múltiples usuarios mediante sus IDs'
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    description: 'ID del expediente a asignar',
    example: 1
  })
  @ApiBody({
    description: 'Array de IDs de usuarios a los que se asignará el expediente',
    schema: {
      type: 'object',
      properties: {
        assigneeIds: {
          type: 'array',
          items: { type: 'number' },
          description: 'Array de IDs de usuarios',
          example: [1, 2, 3],
          minItems: 1
        }
      },
      required: ['assigneeIds']
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Expediente asignado exitosamente'
  })

  async AssignCaseFile(
    @Param('id', ParseIntPipe) id: number,
    @Body('assigneeIds') assigneeIds: number[],
  ): Promise<CaseFile> {
    try {
      if (!assigneeIds || assigneeIds.length === 0) {
        throw new BadRequestException('Debes proporcionar al menos un ID de usuario para asignar.');
      }

      const updatedCaseFile = await this.caseFilesService.AssignCaseFile(id, assigneeIds);

      return updatedCaseFile;
      
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      throw new Error(`Error interno al asignar el expediente: ${error.message}`);
    }
  }

  @Get('TasksAndCasesCounts/:userId')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Obtener conteos para tareas y casos',
    description: 'Obtiene el total de casos asignados y tareas pendientes de un usuario específico'
  })
  @ApiParam({
    name: 'userId',
    type: 'number',
    description: 'ID del usuario para obtener los conteos',
    example: 1
  })
  @ApiResponse({
    status: 200,
    description: 'Conteos obtenidos exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Conteos obtenidos exitosamente' },
        data: {
          type: 'object',
          properties: {
            totalCases: { type: 'number', example: 61, description: 'Total de casos asignados al usuario' },
            pendingTasks: { type: 'number', example: 38, description: 'Total de tareas pendientes del usuario' }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetDashboardCounts(@Param('userId', ParseIntPipe) userId: number, @Req() req: CustomRequest) {
    try {
      if (!req.user || !req.user.id) throw new UnauthorizedException('Usuario no autenticado');

      const counts = await this.caseFilesService.GetDashboardCounts(userId);

      return {
        success: true,
        statusCode: 200,
        message: 'Conteos obtenidos exitosamente',
        data: counts,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      
      throw new Error(`Error interno del servidor: ${error.message}`);
    }
  }
}