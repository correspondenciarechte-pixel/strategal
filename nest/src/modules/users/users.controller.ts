import { Body, Controller, Get, Post, Put, Delete, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody, ApiQuery } from '@nestjs/swagger';
import { UsersCrudService } from './users-crud.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginateUsersDto } from './dto/paginate-users.dto';

@ApiTags('Users Management')
@Controller('users')
export class UsersController {
    constructor(private readonly usersCrudService: UsersCrudService) {}
    
    @Get('paginated')
    @ApiOperation({ summary: 'Get users with pagination and filters' })
    @ApiResponse({ 
        status: 200, 
        description: 'Paginated users retrieved successfully',
        schema: {
            type: 'object',
            properties: {
                success: { type: 'boolean' },
                message: { type: 'string' },
                data: { type: 'array', items: { type: 'object' } },
                meta: {
                    type: 'object',
                    properties: {
                        totalItems: { type: 'number' },
                        totalPages: { type: 'number' },
                        currentPage: { type: 'number' },
                        itemsPerPage: { type: 'number' }
                    }
                },
                timestamp: { type: 'string' }
            }
        }
    })
    @ApiQuery({ name: 'search', required: false, type: String, description: 'Search in firstName, lastName or email' })
    @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10, max: 100)' })
    @ApiQuery({ name: 'sortBy', required: false, type: String, description: 'Sort by field (default: createdAt)', enum: ['createdAt', 'updatedAt', 'firstName', 'lastName', 'email'] })
    @ApiQuery({ name: 'sortOrder', required: false, enum: ['ASC', 'DESC'], description: 'Sort order (default: DESC)' })
    GetUsersPaginated(@Query() filters: PaginateUsersDto) {
        return this.usersCrudService.GetUsersPaginated(filters);
    }
    
    @Get('GetAllUsersBySearch')
    @ApiOperation({ summary: 'Get all users or search users' })
    @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
    GetAllUsers(@Query('search') search?: string, @Query('limit') limit?: number) {
        if (search) {
            return this.usersCrudService.SearchUsers(search, limit);
        }
        return this.usersCrudService.GetAllUsers();
    }

    @Get('GetUsersByCaseFile/:caseFileId')
    @ApiOperation({ summary: 'Get users assigned to a specific case file' })
    @ApiParam({ name: 'caseFileId', description: 'Case File ID' })
    @ApiQuery({ name: 'search', required: false, type: String, description: 'Search term to filter users' })
    @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Maximum number of results' })
    @ApiResponse({ status: 200, description: 'Users assigned to case file retrieved successfully' })
    GetUsersByCaseFile(
        @Param('caseFileId') caseFileId: number,
        @Query('search') search?: string,
        @Query('limit') limit?: number
    ) {
        return this.usersCrudService.SearchUsersByCaseFile(caseFileId, search, limit);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Get user by ID' })
    @ApiParam({ name: 'id', description: 'User ID' })
    @ApiResponse({ status: 200, description: 'User retrieved successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    GetUserById(@Param('id') id: number) {
        return this.usersCrudService.GetUserById(id);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Update user information' })
    @ApiParam({ name: 'id', description: 'User ID' })
    @ApiBody({ type: UpdateUserDto })
    @ApiResponse({ status: 200, description: 'User updated successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    UpdateUser(@Param('id') id: number, @Body() updateData: UpdateUserDto) {
        return this.usersCrudService.UpdateUser(id, updateData);
    }

    @ApiParam({ name: 'id', description: 'User ID' })
    @ApiResponse({ status: 200, description: 'User deleted successfully' })
    @ApiResponse({ status: 404, description: 'User not found' })
    @Delete(':id')
    @ApiOperation({ summary: 'Delete user' })
    DeleteUser(@Param('id') id: number) {
        return this.usersCrudService.DeleteUser(id);
    }
}
