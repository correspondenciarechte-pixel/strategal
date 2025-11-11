import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { ImpiTrackingTablesService } from './impi-tracking-table.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';

@ApiTags('impi-tracking-tables')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('impi-tracking-tables')
export class ImpiTrackingTablesController {
  constructor(private readonly impiTrackingTablesService: ImpiTrackingTablesService) {}

  @Get()
  @ApiOperation({ summary: 'Listar tablas IMPI con sus headers configurados' })
  @ApiResponse({ status: 200, description: 'Listado de tablas IMPI' })
  async FindAll() {
    const tables = await this.impiTrackingTablesService.FindAllWithHeaders();
    return {
      success: true,
      statusCode: 200,
      message: 'Tablas IMPI obtenidas correctamente',
      data: tables,
      timestamp: new Date().toISOString(),
    };
  }
}

