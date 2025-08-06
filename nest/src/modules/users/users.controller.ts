import { Body, Controller, Get, Post, Put, Delete, Param } from '@nestjs/common';
import { UsersCrudService } from './users-crud.service';

@Controller('users')
export class UsersController {
    constructor(private readonly usersCrudService: UsersCrudService) {}
    
    // ✅ Jarabesoft Standard: Users controller only for user management, not auth
    @Get()
    GetAllUsers() {
        return this.usersCrudService.GetAllUsers();
    }

    @Get(':id')
    GetUserById(@Param('id') id: number) {
        return this.usersCrudService.GetUserById(id);
    }

    @Put(':id')
    UpdateUser(@Param('id') id: number, @Body() updateData: any) {
        return this.usersCrudService.UpdateUser(id, updateData);
    }

    @Delete(':id')
    DeleteUser(@Param('id') id: number) {
        return this.usersCrudService.DeleteUser(id);
    }
}
