import { Body, Controller, Get, Post, Put, Delete, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';
import { UsersCrudService } from './users-crud.service';
import { UpdateUserDto } from './dto/update-user.dto';

@ApiTags('Users Management')
@Controller('users')
export class UsersController {
    constructor(private readonly usersCrudService: UsersCrudService) {}
    
    @Get('GetAllUsersBySearch')
    @ApiOperation({ summary: 'Get all users or search users' })
    @ApiResponse({ status: 200, description: 'Users retrieved successfully' })
    GetAllUsers(@Query('search') search?: string, @Query('limit') limit?: number) {
        if (search) {
            return this.usersCrudService.SearchUsers(search, limit);
        }
        return this.usersCrudService.GetAllUsers();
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
