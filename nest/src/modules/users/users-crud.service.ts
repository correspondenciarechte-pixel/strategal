import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './users.entity';

@Injectable()
export class UsersCrudService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
    ) {}

    // ✅ Jarabesoft Standard: CRUD methods for user management
    async GetAllUsers(): Promise<any> {
        try {
            const users = await this.userRepository.find({
                relations: ['rolesMapping', 'rolesMapping.role'],
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active']
            });

            return {
                success: true,
                message: 'Users retrieved successfully',
                data: users.map(user => ({
                    ...user,
                    role: user.rolesMapping?.role?.name || 'User'
                })),
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error retrieving users: ${error.message}`);
        }
    }

    async GetUserById(id: number): Promise<any> {
        try {
            const user = await this.userRepository.findOne({
                where: { id },
                relations: ['rolesMapping', 'rolesMapping.role'],
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active']
            });

            if (!user) {
                throw new Error('User not found');
            }

            return {
                success: true,
                message: 'User retrieved successfully',
                data: {
                    ...user,
                    role: user.rolesMapping?.role?.name || 'User'
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error retrieving user: ${error.message}`);
        }
    }

    async UpdateUser(id: number, updateData: any): Promise<any> {
        try {
            const user = await this.userRepository.findOne({ where: { id } });
            if (!user) {
                throw new Error('User not found');
            }

            // Remove sensitive fields from update
            delete updateData.password;
            delete updateData.id;

            await this.userRepository.update(id, updateData);

            return {
                success: true,
                message: 'User updated successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error updating user: ${error.message}`);
        }
    }

    async DeleteUser(id: number): Promise<any> {
        try {
            const user = await this.userRepository.findOne({ where: { id } });
            if (!user) {
                throw new Error('User not found');
            }

            await this.userRepository.remove(user);

            return {
                success: true,
                message: 'User deleted successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error deleting user: ${error.message}`);
        }
    }
}