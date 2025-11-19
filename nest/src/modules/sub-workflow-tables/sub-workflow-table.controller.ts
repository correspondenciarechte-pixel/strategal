import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags, ApiQuery } from '@nestjs/swagger';
import { SubWorkflowTablesService } from './sub-workflow-table.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@ApiTags('sub-workflow-tables')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('sub-workflow-tables')
export class SubWorkflowTablesController {
  constructor(private readonly subWorkflowTablesService: SubWorkflowTablesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar tablas de sub-workflows con sus headers configurados' })
  @ApiResponse({ status: 200, description: 'Listado de tablas de sub-workflows' })
  @ApiQuery({ name: 'authorityId', required: false, type: Number, description: 'ID de la autoridad para filtrar' })
  @ApiQuery({ name: 'subjectId', required: false, type: Number, description: 'ID de la materia para filtrar' })
  async FindAll(
    @Query('authorityId') authorityId?: string,
    @Query('subjectId') subjectId?: string,
  ) {
    const params: { authorityId?: number; subjectId?: number } = {};
    
    if (authorityId) {
      const parsed = parseInt(authorityId, 10);
      if (!isNaN(parsed)) {
        params.authorityId = parsed;
      }
    }
    
    if (subjectId) {
      const parsed = parseInt(subjectId, 10);
      if (!isNaN(parsed)) {
        params.subjectId = parsed;
      }
    }

    const tables = await this.subWorkflowTablesService.FindAllWithHeaders(params);
    return {
      success: true,
      statusCode: 200,
      message: 'Tablas de sub-workflows obtenidas correctamente',
      data: tables,
      timestamp: new Date().toISOString(),
    };
  }
}

