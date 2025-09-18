import { Controller, Get, Post, Body, Patch, Param, Delete, HttpCode, HttpStatus, ParseIntPipe, Req, UseGuards, UseInterceptors, UploadedFiles, BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CaseFilesService } from './case-file.service';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { FilesInterceptor } from '@nestjs/platform-express';

@Controller('case-files')
@UseGuards(AuthGuard)
export class CaseFilesController {
  constructor(
    private readonly caseFilesService: CaseFilesService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>, 
  ) {}

  @Post()
@UseInterceptors(FilesInterceptor('files'))
@ApiConsumes('multipart/form-data')
@ApiBearerAuth()
@ApiOperation({ summary: 'Crear nuevo expediente con archivos' })
@ApiResponse({
  status: 201,
  description: 'Expediente creado exitosamente',
})
async create(
  @Body() body: any,
  @UploadedFiles() files: Express.Multer.File[],
  @Req() req: any 
) {
  try {
    console.log('Files received:', files?.map(f => ({ 
      originalname: f.originalname, 
      mimetype: f.mimetype, 
      size: f.size 
    })));

    if (!req.user || !req.user.id) {
      throw new UnauthorizedException('Usuario no autenticado');
    }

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

    if (!data.module || !data.caseNumber) {
      throw new BadRequestException('Faltan campos requeridos: module y caseNumber');
    }

    if (!Array.isArray(data.userId) || data.userId.length === 0) {
      throw new BadRequestException('Se debe asignar al menos un usuario');
    }

    const requirementFiles = files?.filter(f => f.originalname.includes('requisito')) || [];
    const supportFiles = files?.filter(f => !f.originalname.includes('requisito')) || [];

    if (!this.usersRepository) {
      throw new Error('Repository de usuarios no disponible');
    }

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