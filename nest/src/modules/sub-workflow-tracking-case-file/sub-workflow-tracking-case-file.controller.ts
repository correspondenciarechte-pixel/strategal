import { Body, Controller, Get, Post, Query, UseGuards, Req, Param, ParseIntPipe, UseInterceptors, UploadedFile } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags, ApiParam, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { SubWorkflowTrackingCaseFileService } from './sub-workflow-tracking-case-file.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { CreateSubWorkflowStatusDto } from './dto/create-sub-workflow-status.dto';
import { CreateSubWorkflowTableChangeDto } from './dto/create-sub-workflow-table-change.dto';
import { CustomRequest } from '../../common/interfaces/custom-request.interface';

@ApiTags('sub-workflow-tracking-case-file')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('sub-workflow-tracking-case-file')
export class SubWorkflowTrackingCaseFileController {
  constructor(private readonly subWorkflowTrackingCaseFileService: SubWorkflowTrackingCaseFileService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener datos de seguimiento de sub-workflow por tabla' })
  @ApiResponse({ status: 200, description: 'Datos de tabla de sub-workflow obtenidos correctamente' })
  async FindByTable(
    @Query('tableId') tableId?: string,
    @Query('tableName') tableName?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('isDirectAppeal') isDirectAppeal?: string,
    @Query('roomId') roomId?: string,
    @Query('isOverdue') isOverdue?: string,
  ): Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: unknown;
    timestamp: string;
  }> {
    const parsedTableId = tableId !== undefined ? Number(tableId) : undefined;
    const parsedPage = page !== undefined ? Number(page) : undefined;
    const parsedLimit = limit !== undefined ? Number(limit) : undefined;
    const parsedIsDirectAppeal = isDirectAppeal !== undefined 
      ? (isDirectAppeal === 'true' || isDirectAppeal === '1')
      : undefined;
    const parsedRoomId = roomId !== undefined ? Number(roomId) : undefined;
    const parsedIsOverdue = isOverdue !== undefined
      ? (isOverdue === 'true' || isOverdue === '1')
        ? true
        : (isOverdue === 'false' || isOverdue === '0')
          ? false
          : undefined
      : undefined;

    const data = await this.subWorkflowTrackingCaseFileService.FetchTableData({
      tableId: parsedTableId && !Number.isNaN(parsedTableId) ? parsedTableId : undefined,
      tableName,
      search,
      page: parsedPage && !Number.isNaN(parsedPage) ? parsedPage : undefined,
      limit: parsedLimit && !Number.isNaN(parsedLimit) ? parsedLimit : undefined,
      isDirectAppeal: parsedIsDirectAppeal,
      roomId: parsedRoomId && !Number.isNaN(parsedRoomId) ? parsedRoomId : undefined,
      isOverdue: parsedIsOverdue,
    });
    return {
      success: true,
      statusCode: 200,
      message: 'Datos de tabla de sub-workflow obtenidos correctamente',
      data,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('status')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Crear o actualizar status de sub-workflow para un expediente' })
  @ApiResponse({ status: 201, description: 'Status creado o actualizado correctamente' })
  async CreateOrUpdateStatus(
    @Body() dto: CreateSubWorkflowStatusDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: CustomRequest,
  ): Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: unknown;
    timestamp: string;
  }> {
    const userId = req.user?.id;
    const status = await this.subWorkflowTrackingCaseFileService.CreateOrUpdateStatus(dto, userId, file);
    return {
      success: true,
      statusCode: 201,
      message: 'Status creado o actualizado correctamente',
      data: status,
      timestamp: new Date().toISOString(),
    };
  }

  @Post('table-change')
  @ApiOperation({ summary: 'Crear un registro de cambio de tabla para un expediente' })
  @ApiResponse({ status: 201, description: 'Cambio de tabla registrado correctamente' })
  async CreateTableChange(
    @Body() dto: CreateSubWorkflowTableChangeDto,
    @Req() req: CustomRequest,
  ): Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: unknown;
    timestamp: string;
  }> {
    const userId = req.user?.id;
    const change = await this.subWorkflowTrackingCaseFileService.CreateTableChange(dto, userId);
    return {
      success: true,
      statusCode: 201,
      message: 'Cambio de tabla registrado correctamente',
      data: change,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('table-changes/:caseFileId')
  @ApiOperation({ summary: 'Obtener historial de cambios de tabla para un expediente' })
  @ApiParam({ name: 'caseFileId', description: 'ID del expediente' })
  @ApiResponse({ status: 200, description: 'Historial de cambios obtenido correctamente' })
  async GetTableChanges(
    @Param('caseFileId', ParseIntPipe) caseFileId: number,
    @Query('trackingTableId') trackingTableId?: string,
    @Query('includeInactive') includeInactive?: string,
  ): Promise<{
    success: boolean;
    statusCode: number;
    message: string;
    data: unknown;
    timestamp: string;
  }> {
    const parsedTableId = trackingTableId ? parseInt(trackingTableId, 10) : undefined;
    const parsedIncludeInactive = includeInactive === 'true' || includeInactive === '1';
    const changes = await this.subWorkflowTrackingCaseFileService.GetTableChanges(
      caseFileId,
      parsedTableId && !isNaN(parsedTableId) ? parsedTableId : undefined,
      true,
    );
    return {
      success: true,
      statusCode: 200,
      message: 'Historial de cambios obtenido correctamente',
      data: changes,
      timestamp: new Date().toISOString(),
    };
  }
}

