import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ImpiTrackingCaseFileService } from './impi-tracking-case-file.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@ApiTags('impi-tracking-case-file')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('impi-tracking-case-file')
export class ImpiTrackingCaseFileController {
  constructor(private readonly impiTrackingCaseFileService: ImpiTrackingCaseFileService) {}

  @Get()
  @ApiOperation({ summary: 'Obtener datos de seguimiento IMPI por tabla' })
  @ApiResponse({ status: 200, description: 'Datos de tabla IMPI obtenidos correctamente' })
  async FindByTable(
    @Query('tableId') tableId?: string,
    @Query('tableName') tableName?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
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

    const data = await this.impiTrackingCaseFileService.FetchTableData({
      tableId: parsedTableId && !Number.isNaN(parsedTableId) ? parsedTableId : undefined,
      tableName,
      search,
      page: parsedPage && !Number.isNaN(parsedPage) ? parsedPage : undefined,
      limit: parsedLimit && !Number.isNaN(parsedLimit) ? parsedLimit : undefined,
    });
    return {
      success: true,
      statusCode: 200,
      message: 'Datos de tabla IMPI obtenidos correctamente',
      data,
      timestamp: new Date().toISOString(),
    };
  }
}

