import { Controller, Post, UseGuards, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { OverdueCasesService } from './overdue-cases.service';
import { AuthGuard as JwtAuthGuard } from '../user-access-tokens/jwt.guard';
import { RoleGuard } from '../../auth/decorators/guards/roles.guard';
import { Role } from '../../auth/role.decorator';

@ApiTags('Overdue Cases')
@Controller('overdue-cases')
@UseGuards(JwtAuthGuard, RoleGuard)
@ApiBearerAuth()
export class OverdueCasesController {
  constructor(private readonly overdueCasesService: OverdueCasesService) {}

  @Post('check')
  @Role('admin', 'superadmin')
  @ApiOperation({ summary: 'Ejecutar revisión manual de casos rezagados' })
  @ApiResponse({ status: 200, description: 'Revisión de casos rezagados ejecutada correctamente' })
  async checkOverdueCases() {
    const result = await this.overdueCasesService.checkOverdueCasesManually();
    return {
      success: true,
      statusCode: 200,
      message: 'Revisión de casos rezagados ejecutada correctamente',
      data: result,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('status')
  @Role('admin', 'superadmin', 'user')
  @ApiOperation({ summary: 'Obtener estadísticas de casos rezagados' })
  @ApiResponse({ status: 200, description: 'Estadísticas de casos rezagados' })
  async getOverdueStatus() {
    const overdueCount = await this.overdueCasesService.getOverdueCount();
    return {
      success: true,
      statusCode: 200,
      message: 'Estadísticas de casos rezagados',
      data: {
        overdueCount,
        lastCheck: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    };
  }
}

