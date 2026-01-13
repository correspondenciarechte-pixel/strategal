import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Delete, 
  HttpCode, 
  HttpStatus, 
  ParseIntPipe, 
  Req, 
  UseGuards, 
  UseInterceptors, 
  UploadedFiles, 
  BadRequestException, 
  ForbiddenException, 
  NotFoundException, 
  UnauthorizedException, 
  Query,
  UsePipes,
  ValidationPipe,
  PipeTransform,
  ArgumentMetadata,
  Injectable
} from '@nestjs/common';
import { FormDataTransformInterceptor } from '../../common/interceptors/form-data-transform.interceptor';
import { CaseFilesService, CaseFileFilters } from './case-file.service';
import { Public } from '../user-access-tokens/jwt-public';
import { CaseFile } from './case-file.entity';
import { CreateCaseFileDto } from './dto/case-file.dto';
import { CreateCaseFileRequestDto } from './dto/create-case-file-request.dto';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiConsumes } from '@nestjs/swagger';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { FilesInterceptor } from '@nestjs/platform-express';
import { PayloadDto } from '../user-access-tokens/dto/payload.dto';
import { GetCasesPaginatedDto } from './dto/get-cases-paginated.dto';
import { DocumentsService } from '../document/document.service';
import { UpdateCaseFileExtraInfoDto } from './dto/update-case-file-extra-info.dto';

@Injectable()
class NoValidationPipe implements PipeTransform {
  transform(value: any, metadata: ArgumentMetadata) {
    return value;
  }
}

@Controller('case-files')
export class CaseFilesController{
  constructor(
    private readonly caseFilesService: CaseFilesService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    private readonly documentsService: DocumentsService,
  ) {}

  @Post('')
  @Post('CreateCaseFile')
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FilesInterceptor('files'),
    FormDataTransformInterceptor
  )
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Crear nuevo expediente con archivos' })
  @ApiResponse({
    status: 201,
    description: 'Expediente creado exitosamente',
  })
  async CreateCaseFile(
    @Body() requestDto: CreateCaseFileRequestDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Req() req: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);
      
      const caseFileData = this.caseFilesService.MapToCreateCaseFileDto(requestDto);
      
      const result = await this.caseFilesService.FindOrCreateCasefile(
        caseFileData,
        req.user as unknown as PayloadDto);

      return this.caseFilesService.BuildSuccessResponse(result);

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  


  @Patch(':id/update-case-number')
  @UseGuards(AuthGuard)
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Actualizar solo el número de expediente',
    description: 'Permite actualizar el caseNumber de un expediente sin requerir privilegios especiales',
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    description: 'ID del expediente a actualizar',
    example: 1,
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        caseNumber: {
          type: 'string',
          nullable: true,
          description: 'Nuevo número de expediente. Dejar vacío o null para limpiarlo.',
          example: 'EXP-2025-001',
        },
      },
    },
  })
  async UpdateCaseNumber(
    @Param('id', ParseIntPipe) id: number,
    @Body('caseNumber') caseNumber: string | null,
    @Req() req: CustomRequest,
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const updated = await this.caseFilesService.UpdateCaseNumber(
        id,
        caseNumber,
        req.user as unknown as PayloadDto,
      );

      return {
        success: true,
        statusCode: 200,
        message: 'Número de expediente actualizado exitosamente',
        data: updated,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Patch(':id/AssignCaseFile')
  @UseGuards(AuthGuard)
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

    /// seguimiento de expedientes con paginación, búsqueda, subjects y filtros ///

  @Get('GetAllCasesPaginated')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Obtener todos los casos con paginación',
    description: 'Obtiene casos con paginación, ordenamiento y búsqueda opcional por ID (si el término es numérico), número de expediente o nombre de cliente'
  })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async GetAllCasesPaginated(
    @Query() query: GetCasesPaginatedDto,
    @Req() req?: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const filters: CaseFileFilters = {
        page: query.page ? Number(query.page) : 1,
        limit: query.limit ? Number(query.limit) : 10,
        search: query.search?.trim() || '',
        sortBy: query.sortBy || 'caseNumber',
        sortOrder: (query.sortOrder as any) || 'DESC',
        subjectId: (query as any).subjectId ? Number((query as any).subjectId) : undefined,
        authorityId: query.authorityId ? Number(query.authorityId) : undefined,
        isDirectAppeal: (query as any).isDirectAppeal !== undefined 
          ? (query as any).isDirectAppeal === 'true' || (query as any).isDirectAppeal === true
          : undefined,
        roomId: (query as any).roomId ? Number((query as any).roomId) : undefined,
        isOverdue: query.isOverdue 
      };

      const result = await this.caseFilesService.GetAllCasesPaginated(filters);

      return {
        success: true,
        statusCode: 200,
        message: 'Casos obtenidos exitosamente',
        data: result,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Get('SearchCasesPaginated')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Buscar casos con paginación',
    description: 'Busca casos por ID (si el término es numérico), número de expediente o nombre de cliente con paginación'
  })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true })) 
  async SearchCasesPaginated(
    @Query() query: GetCasesPaginatedDto,
    @Req() req?: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

        if (!query.search || query.search.trim().length === 0) {
          throw new BadRequestException('El parámetro de búsqueda es requerido');
        }

        const filters: CaseFileFilters = {
          page: query.page ? Number(query.page) : 1,
          limit: query.limit ? Number(query.limit) : 10,
          sortBy: query.sortBy || 'caseNumber',
          sortOrder: (query.sortOrder as any) || 'ASC',
          subjectId: (query as any).subjectId ? Number((query as any).subjectId) : undefined,
          authorityId: query.authorityId ? Number(query.authorityId) : undefined,
          isDirectAppeal: (query as any).isDirectAppeal !== undefined 
            ? (query as any).isDirectAppeal === 'true' || (query as any).isDirectAppeal === true
            : undefined,
          roomId: (query as any).roomId ? Number((query as any).roomId) : undefined,
          isOverdue: query.isOverdue
        };

        const result = await this.caseFilesService.SearchCasesPaginated(
          query.search.trim(), 
          filters
        );

        return {
          success: true,
          statusCode: 200,
          message: 'Búsqueda completada exitosamente',
          data: result,
          timestamp: new Date().toISOString()
        };

      } catch (error) {
        this.caseFilesService.HandleControllerError(error);
      }
    }

    /// Obtener todas las materias (subjects) ///

    @Get('GetAllSubjects')
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Obtener todas las materias',
      description: 'Obtiene la lista de todas las materias (subjects) disponibles'
    })
    @ApiResponse({
      status: 200,
      description: 'Materias obtenidas exitosamente',
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          statusCode: { type: 'number', example: 200 },
          message: { type: 'string', example: 'Materias obtenidas exitosamente' },
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number', example: 8 },
                name: { type: 'string', example: 'ADMINISTRATIVO' }
              }
            }
          },
          timestamp: { type: 'string', format: 'date-time' }
        }
      }
    })
    async GetAllSubjects(@Req() req: CustomRequest) {
      try {
        this.caseFilesService.ValidateUser(req.user);

        const subjects = await this.caseFilesService.GetAllSubjects();

        return {
          success: true,
          statusCode: 200,
          message: 'Materias obtenidas exitosamente',
          data: subjects,
          timestamp: new Date().toISOString()
        };

      } catch (error) {
        this.caseFilesService.HandleControllerError(error);
      }
    }




  @Get('GetCaseBySearch')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Buscar casos por ID, número de expediente o cliente',
    description: 'Busca casos por ID (si el término es numérico), número de expediente (caseNumber) o nombre de cliente'
  })
  @ApiParam({
    name: 'search',
    type: 'string',
    description: 'Término de búsqueda: ID numérico, número de expediente o nombre de cliente',
    example: '123 o EXP-2024-001 o Juan Pérez'
  })
  @ApiResponse({
    status: 200,
    description: 'Casos encontrados exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Casos encontrados exitosamente' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              caseNumber: { type: 'string', example: 'EXP-2024-001' },
              currentStage: { type: 'string', example: 'Inicial' },
              caseStatus: { type: 'string', example: 'activo' },
              lastUpdateDate: { type: 'string', format: 'date', example: '2024-01-20' }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetCaseBySearch(@Query('search') search: string, @Req() req: CustomRequest) {
    try {
      this.caseFilesService.ValidateUser(req.user);
      if (!search || search.trim().length === 0)   throw new BadRequestException('El parámetro de búsqueda es requerido');

      const cases = await this.caseFilesService.GetCaseBySearch(search.trim());

      return {
        success: true,
        statusCode: 200,
        message: 'Casos encontrados exitosamente',
        data: cases,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
      
    }

  @Get('GetAmparoCaseBySearch')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Buscar casos de amparo por ID, número de expediente o cliente',
    description: 'Busca casos de amparo por ID (si el término es numérico), número de expediente o nombre de cliente'
  })
  @ApiParam({
    name: 'search',
    type: 'string',
    description: 'Término de búsqueda: ID numérico, número de expediente o nombre de cliente',
    example: '123 o EXP-2024-001 o Juan Pérez'
  })
  @ApiResponse({
    status: 200,
    description: 'Casos de amparo encontrados exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Casos de amparo encontrados exitosamente' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              caseNumber: { type: 'string', example: 'EXP-2024-001' },
              currentStage: { type: 'string', example: 'Inicial' },
              caseStatus: { type: 'string', example: 'activo' },
              lastUpdateDate: { type: 'string', format: 'date', example: '2024-01-20' }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetAmparoCaseBySearch(@Query('search') search: string, @Req() req: CustomRequest) {
    try {
      this.caseFilesService.ValidateUser(req.user);
      if (!search || search.trim().length === 0) {
        throw new BadRequestException('El parámetro de búsqueda es requerido');
      }

      const cases = await this.caseFilesService.GetAmparoCaseBySearch(search.trim());

      return {
        success: true,
        statusCode: 200,
        message: 'Casos de amparo encontrados exitosamente',
        data: cases,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }



    @Get('GetAllCases')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Obtener todos los casos',
      description: 'Obtiene todos los casos sin filtros para la vista de seguimiento'
    })
    @ApiResponse({
      status: 200,
      description: 'Casos obtenidos exitosamente',
      schema: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          statusCode: { type: 'number', example: 200 },
          message: { type: 'string', example: 'Todos los casos obtenidos exitosamente' },
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'number', example: 1 },
                caseNumber: { type: 'string', example: 'EXP-2024-001' },
                location: { type: 'string', example: 'LINEA' },
                observations: { type: 'string', example: 'Efectivo apec...' },
                currentStage: { type: 'string', example: 'Inicial' },
                caseStatus: { type: 'string', example: 'activo' },
                lastUpdateDate: { type: 'string', format: 'date', example: '2024-01-20' }
              }
            }
          },
          timestamp: { type: 'string', format: 'date-time' }
        }
      }
    })
    async GetAllCases(@Req() req: CustomRequest, @Query('limit') limit?: number) {
      try {
        this.caseFilesService.ValidateUser(req.user);

        const caseLimit = limit && limit > 0 ? limit : 100;
        const cases = await this.caseFilesService.GetAllCases(caseLimit);

        return {
          success: true,
          statusCode: 200,
          message: 'Todos los casos obtenidos exitosamente',
          data: cases,
          timestamp: new Date().toISOString()
        };

      } catch (error) {
        this.caseFilesService.HandleControllerError(error);
      }
    }

    @Public()
    @Get('SubjectsAndAuthoritiesSummaryAll')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Obtener resumen completo de materias y autoridades',
      description: 'Obtiene todas las materias con sus autoridades y estadísticas de todos los casos y tareas pendientes. Disponible para todos los usuarios autenticados.'
    })
    @ApiResponse({
      status: 200,
      description: 'Resumen completo obtenido exitosamente'
    })
    async GetSubjectsAndAuthoritiesSummaryAll(@Req() req: CustomRequest) {
      try {
        const summary = await this.caseFilesService.GetSubjectsAndAuthoritiesSummaryAll();

        return {
          success: true,
          statusCode: 200,
          message: 'Resumen completo de materias y autoridades obtenido exitosamente',
          data: summary,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        throw error;
      }
    }

    @Post(':id/upload-documents')
    @UseGuards(AuthGuard)
    @UseInterceptors(FilesInterceptor('files', 50))
    @UsePipes(new NoValidationPipe())
    @ApiBearerAuth()
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ 
      summary: 'Subir documentos directamente al expediente',
      description: 'Permite subir uno o múltiples archivos directamente al expediente con el tipo "Agregados al expediente". Los archivos de una carpeta se agrupan en un mismo slot del historial.'
    })
    @ApiParam({
      name: 'id',
      type: 'number',
      description: 'ID del expediente',
      example: 1
    })
    @ApiBody({
      schema: {
        type: 'object',
        properties: {
          files: {
            type: 'array',
            items: {
              type: 'string',
              format: 'binary'
            },
            description: 'Archivos a subir. Puede ser un archivo individual o múltiples archivos de una carpeta.'
          }
        }
      }
    })
    @ApiResponse({
      status: 200,
      description: 'Documentos subidos exitosamente',
    })
    @ApiResponse({
      status: 404,
      description: 'Expediente no encontrado',
    })
    @ApiResponse({
      status: 400,
      description: 'Error en la solicitud',
    })
    async UploadDocumentsToCaseFile(
      @Param('id', ParseIntPipe) id: number,
      @UploadedFiles() files: Express.Multer.File[],
      @Req() req: CustomRequest
    ) {
      console.log(`[UploadDocumentsToCaseFile] Endpoint llamado para expediente ${id} con ${files?.length || 0} archivo(s)`);
      
      try {
        if (!req.user) {
          console.error('[UploadDocumentsToCaseFile] Error: Usuario no autenticado');
          throw new UnauthorizedException('Usuario no autenticado');
        }
        
        this.caseFilesService.ValidateUser(req.user);
        console.log(`[UploadDocumentsToCaseFile] Usuario validado: ${req.user.id}`);

        if (!files || files.length === 0) {
          throw new BadRequestException('No se proporcionaron archivos para subir');
        }

        const caseFile = await this.caseFilesService.FindOne(id);
        if (!caseFile) {
          throw new NotFoundException(`Expediente con ID ${id} no encontrado`);
        }

        const uploadBatchId = files.length > 1 
          ? `batch-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
          : null;
        
        const uploadedDocuments = [];
        
        for (const file of files) {
          const document = await this.documentsService.CreateWithType(
            {
              caseFile: { id: id } as any,
              documentTypeName: 'Agregados al expediente',
              observations: null,
              uploadBatchId: uploadBatchId,
            },
            file,
            id,
            req.user.id
          );

          uploadedDocuments.push(document);
        }

        return {
          success: true,
          statusCode: 200,
          message: `${uploadedDocuments.length} documento(s) subido(s) exitosamente`,
          data: uploadedDocuments,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        if (error instanceof BadRequestException || 
            error instanceof NotFoundException || 
            error instanceof UnauthorizedException) {
          throw error;
        }
        console.error('Error en UploadDocumentsToCaseFile:', error);
        this.caseFilesService.HandleControllerError(error);
      }
    }

    @Get('history/:id')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Obtener historial del expediente',
      description: 'Obtiene el historial completo de documentos y tareas del expediente'
    })
    @ApiParam({
      name: 'id',
      type: 'number',
      description: 'ID del expediente',
      example: 1
    })
    async GetCaseFileHistory(@Param('id', ParseIntPipe) id: number, @Req() req: CustomRequest) {
      try {
        this.caseFilesService.ValidateUser(req.user);
        
        const q = (req.query?.q as string) || '';
        const orderParam = (req.query?.order as string) || 'chronological';
        const order = orderParam === 'alphabetical' ? 'alphabetical' : 'chronological';
        const page = req.query?.page ? Number(req.query.page) : 1;
        const limit = req.query?.limit ? Number(req.query.limit) : 10;
        const history = await this.caseFilesService.GetCaseFileHistory(id, { q, order, page, limit });
        
        return {
          success: true,
          statusCode: 200,
          message: 'Historial obtenido exitosamente',
          data: history,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        this.caseFilesService.HandleControllerError(error);
      }
    }

    @Get(':id')
    @UseGuards(AuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ 
      summary: 'Obtener expediente por ID',
      description: 'Obtiene los detalles de un expediente específico por su ID'
    })
    @ApiParam({
      name: 'id',
      type: 'number',
      description: 'ID del expediente',
      example: 1
    })
    @ApiResponse({
      status: 200,
      description: 'Expediente encontrado exitosamente'
    })
    async GetById(@Param('id', ParseIntPipe) id: number, @Req() req: CustomRequest) {
      try {
        this.caseFilesService.ValidateUser(req.user);
        
        const caseFile = await this.caseFilesService.FindOne(id);
        
        if (!caseFile) {
          throw new NotFoundException(`Expediente con ID ${id} no encontrado`);
        }
        
        return {
          success: true,
          statusCode: 200,
          message: 'Expediente encontrado exitosamente',
          data: caseFile,
          timestamp: new Date().toISOString()
        };
      } catch (error) {
        this.caseFilesService.HandleControllerError(error);
      }
    }

  @Get('ForEdit/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Obtener expediente para edición',
    description: 'Obtiene todos los datos necesarios de un expediente para poder editarlo'
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    description: 'ID del expediente',
    example: 1
  })
  @ApiResponse({
    status: 200,
    description: 'Expediente obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Expediente obtenido exitosamente' },
        data: {
          type: 'object',
          properties: {
            id: { type: 'number', example: 1 },
            caseNumber: { type: 'string', example: 'EXP-2024-001' },
            location: { type: 'string', example: 'Ciudad de México' },
            observations: { type: 'string', example: 'Observaciones del expediente' },
            caseStatus: { type: 'string', example: 'activo' },
            subject: {
              type: 'object',
              properties: {
                id: { type: 'number', example: 1 },
                name: { type: 'string', example: 'PROPIEDAD INTELECTUAL' }
              }
            },
            authority: {
              type: 'object',
              properties: {
                id: { type: 'number', example: 1 },
                name: { type: 'string', example: 'IMPI' }
              }
            },
            client: {
              type: 'object',
              properties: {
                id: { type: 'number', example: 1 },
                name: { type: 'string', example: 'Juan Pérez' },
                email: { type: 'string', example: 'juan@example.com' },
                phoneNumber: { type: 'string', example: '5551234567' }
              }
            },
            assignedUsers: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'number', example: 1 },
                  firstName: { type: 'string', example: 'María' },
                  lastName: { type: 'string', example: 'García' },
                  email: { type: 'string', example: 'maria@example.com' }
                }
              }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetCaseFileForEdit(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const caseFile = await this.caseFilesService.GetCaseFileForEdit(id);

      return {
        success: true,
        statusCode: 200,
        message: 'Expediente obtenido exitosamente',
        data: caseFile,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Patch('UpdateBasicInfo/:id')
  @UseGuards(AuthGuard)
  @UseInterceptors(FilesInterceptor('files'))
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @ApiConsumes('multipart/form-data')
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Actualizar información básica del expediente',
    description: 'Actualiza campos básicos del expediente (número, ubicación, materia, autoridad, usuarios). NO permite cambiar el cliente.'
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    description: 'ID del expediente a actualizar',
    example: 1
  })
  @ApiResponse({
    status: 200,
    description: 'Expediente actualizado exitosamente'
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes autorización para editar expedientes'
  })
  async UpdateCaseFileBasicInfo(
    @Param('id', ParseIntPipe) id: number,
    @Body() requestDto: CreateCaseFileRequestDto,
    @Req() req: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const updateData = {
        caseNumber: requestDto.caseNumber,
        location: requestDto.location,
        observations: requestDto.observations,
        subjectId: requestDto.subjectId,
        authorityId: requestDto.authorityId,
        userId: requestDto.userId
      };

      const updatedCaseFile = await this.caseFilesService.UpdateCaseFileBasicInfo(
        id,
        updateData,
        req.user as unknown as PayloadDto
      );

      return {
        success: true,
        statusCode: 200,
        message: 'Expediente actualizado exitosamente',
        data: updatedCaseFile,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Patch('UpdateRoom/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Actualizar sala del expediente',
    description: 'Actualiza la sala asignada al expediente. Solo disponible para Abogado, Gerente o Socio.'
  })
  @ApiParam({
    name: 'id',
    type: 'number',
    description: 'ID del expediente a actualizar',
    example: 1
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        roomId: {
          type: 'number',
          nullable: true,
          description: 'ID de la sala. null para quitar la sala asignada.',
          example: 1
        }
      }
    }
  })
  @ApiResponse({
    status: 200,
    description: 'Sala del expediente actualizada exitosamente'
  })
  @ApiResponse({
    status: 403,
    description: 'No tienes autorización para cambiar la sala del expediente'
  })
  async UpdateCaseFileRoom(
    @Param('id', ParseIntPipe) id: number,
    @Body('roomId') roomId: number | null,
    @Req() req: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const updatedCaseFile = await this.caseFilesService.UpdateCaseFileRoom(
        id,
        roomId,
        req.user as unknown as PayloadDto
      );

      return {
        success: true,
        statusCode: 200,
        message: 'Sala del expediente actualizada exitosamente',
        data: updatedCaseFile,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Get('TasksAndCasesCounts/:userId')
  @UseGuards(AuthGuard)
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
            pendingTasks: { type: 'number', example: 38, description: 'Total de tareas pendientes del usuario' },
            overdueCases: { type: 'number', example: 5, description: 'Total de casos rezagados del usuario' }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetDashboardCounts(@Param('userId', ParseIntPipe) userId: number, @Req() req: CustomRequest) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const counts = await this.caseFilesService.GetDashboardCounts(userId);

      return {
        success: true,
        statusCode: 200,
        message: 'Conteos obtenidos exitosamente',
        data: counts,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Get('SubjectsAndAuthoritiesSummary/:userId')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ 
    summary: 'Obtener resumen de materias y autoridades por usuario',
    description: 'Obtiene todas las materias (subjects) con sus autoridades y estadísticas de casos y tareas pendientes filtradas por usuario específico'
  })
  @ApiParam({
    name: 'userId',
    type: 'number',
    description: 'ID del usuario para filtrar los datos',
    example: 1
  })
  @ApiResponse({
    status: 200,
    description: 'Resumen obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        statusCode: { type: 'number', example: 200 },
        message: { type: 'string', example: 'Resumen de materias y autoridades obtenido exitosamente' },
        data: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number', example: 1 },
              name: { type: 'string', example: 'PROPIEDAD INTELECTUAL' },
              totalCases: { type: 'number', example: 12, description: 'Casos asignados al usuario en esta materia' },
              pendingTasksCount: { type: 'number', example: 6, description: 'Tareas pendientes del usuario en esta materia' },
              authorities: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: { type: 'number', example: 1 },
                    name: { type: 'string', example: 'IMPI - Instituto Mexicano de la Propiedad Industrial' },
                    type: { type: 'string', example: 'Federal' },
                    casesCount: { type: 'number', example: 12, description: 'Casos del usuario en esta autoridad' },
                    pendingTasksCount: { type: 'number', example: 6, description: 'Tareas pendientes del usuario en esta autoridad' }
                  }
                }
              }
            }
          }
        },
        timestamp: { type: 'string', format: 'date-time' }
      }
    }
  })
  async GetSubjectsAndAuthoritiesSummary(
    @Param('userId', ParseIntPipe) userId: number, 
    @Req() req: CustomRequest
  ) {
    try {
      this.caseFilesService.ValidateUser(req.user);

      const summary = await this.caseFilesService.GetSubjectsAndAuthoritiesSummary(userId);

      return {
        success: true,
        statusCode: 200,
        message: 'Resumen de materias y autoridades obtenido exitosamente',
        data: summary,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Get('ByCllient/:clientId')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Obtener expedientes por cliente',
    description: 'Devuelve la lista de expedientes pertenecientes al cliente indicado'
  })
  @ApiParam({ name: 'clientId', type: 'number', description: 'ID del cliente', example: 1 })
  async GetCaseFilesByClient(@Param('clientId', ParseIntPipe) clientId: number, @Req() req: CustomRequest) {
    try {
      this.caseFilesService.ValidateUser(req.user);
      const result = await this.caseFilesService.GetCaseFilesByClient(clientId);
      return {
        success: true,
        statusCode: 200,
        message: 'Expedientes del cliente obtenidos exitosamente',
        data: result,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.caseFilesService.HandleControllerError(error);
    }
  }

  @Get(':id/extra-info')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Obtener información extra de un expediente' })
  async GetCaseFileExtraInfo(
    @Param('id', ParseIntPipe) id: number,
    @Req() req: CustomRequest,
  ) {
    this.caseFilesService.ValidateUser(req.user);
    const info = await this.caseFilesService.GetCaseFileExtraInfo(id);
    return { success: true, data: info };
  }

  @Patch(':id/extra-info')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar información extra de un expediente' })
  async UpdateCaseFileExtraInfo(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCaseFileExtraInfoDto,
    @Req() req: CustomRequest,
  ) {
    this.caseFilesService.ValidateUser(req.user);
    const info = await this.caseFilesService.UpdateCaseFileExtraInfo(id, dto);
    return { success: true, data: info };
  }
}
