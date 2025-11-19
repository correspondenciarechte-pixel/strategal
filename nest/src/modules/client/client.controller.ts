import { Controller, Get, Post, Patch, Query, UseGuards, Body, HttpCode, HttpStatus, ConflictException } from '@nestjs/common';
import { Param, ParseIntPipe } from '@nestjs/common';
import { ClientsService } from './client.service';
import { AuthGuard } from '../user-access-tokens/jwt.guard';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiBody, ApiParam } from '@nestjs/swagger';
import { PaginateClientsDto } from './dto/paginate-clients.dto';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Controller('clients')
@UseGuards(AuthGuard)
@ApiBearerAuth()
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Get()
  async GetAllClients() {
    return this.clientsService.FindAll();
  }

  @Get('paginated')
  @ApiOperation({ summary: 'Obtener clientes paginados con filtros' })
  GetClientsPaginated(@Query() filters: PaginateClientsDto) {
    return this.clientsService.GetClientsPaginated(filters);
  }

  @Get('search')
  @ApiOperation({ summary: 'Buscar clientes por nombre para autocomplete' })
  SearchByName(@Query('name') name: string) {
    return this.clientsService.FindByName(name);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Crear nuevo cliente' })
  @ApiBody({ type: CreateClientDto })
  @ApiResponse({ status: 201, description: 'Cliente creado correctamente' })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 409, description: 'El email ya está en uso' })
  async Create(@Body() createClientDto: CreateClientDto) {
    try {
      const data = await this.clientsService.Create(createClientDto);
      return {
        success: true,
        message: 'Cliente creado exitosamente',
        data,
      };
    } catch (error) {
      if (error.code === '23505' || error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('El correo electrónico ya está en uso');
      }
      throw error;
    }
  }

  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Actualizar cliente' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiBody({ type: UpdateClientDto })
  @ApiResponse({ status: 200, description: 'Cliente actualizado correctamente' })
  @ApiResponse({ status: 400, description: 'Datos de entrada inválidos' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  @ApiResponse({ status: 409, description: 'El email ya está en uso' })
  async Update(@Param('id', ParseIntPipe) id: number, @Body() updateClientDto: UpdateClientDto) {
    try {
      const data = await this.clientsService.Update(id, updateClientDto);
      return {
        success: true,
        message: 'Cliente actualizado exitosamente',
        data,
      };
    } catch (error) {
      if (error.code === '23505' || error.code === 'ER_DUP_ENTRY') {
        throw new ConflictException('El correo electrónico ya está en uso');
      }
      throw error;
    }
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener cliente por ID' })
  @ApiParam({ name: 'id', description: 'ID del cliente' })
  @ApiResponse({ status: 200, description: 'Cliente obtenido correctamente' })
  @ApiResponse({ status: 404, description: 'Cliente no encontrado' })
  async GetById(@Param('id', ParseIntPipe) id: number) {
    const data = await this.clientsService.FindOne(id);
    return {
      success: true,
      message: 'Cliente obtenido exitosamente',
      data,
    };
  }
}