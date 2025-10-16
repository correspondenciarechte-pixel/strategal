import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { User } from './users.entity';

@Injectable()
export class UsersCrudService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
    ) {}

    async GetAllUsers(): Promise<any> {
        try {
            const users = await this.userRepository.find({
                where: { isDeleted: false },
                relations: ['roleMapping', 'roleMapping.role'],
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active', 'lastLoginAt', 'createdAt', 'updatedAt']
            });

            return {
                success: true,
                message: 'Users retrieved successfully',
                data: users.map(user => ({
                    ...user,
                    role: user.roleMapping?.role?.name || 'User'
                })),
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error retrieving users: ${error.message}`);
        }
    }

    async SearchUsers(searchTerm: string, limit: number = 20): Promise<any> {
        try {
            const searchPattern = `%${searchTerm}%`;
            
            const users = await this.userRepository.find({
                where: [
                    { firstName: Like(searchPattern), isDeleted: false },
                    { lastName: Like(searchPattern), isDeleted: false },
                    { email: Like(searchPattern), isDeleted: false }
                ],
                relations: ['roleMapping', 'roleMapping.role'],
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active', 'lastLoginAt', 'createdAt', 'updatedAt'],
                take: limit,
                order: { firstName: 'ASC' }
            });

            return {
                success: true,
                message: 'Users search completed successfully',
                data: users.map(user => ({
                    ...user,
                    role: user.roleMapping?.role?.name || 'User'
                })),
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error searching users: ${error.message}`);
        }
    }

    async GetUserById(id: number): Promise<any> {
        try {
            const user = await this.userRepository.findOne({
                where: { id },
                relations: ['roleMapping', 'roleMapping.role'],
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active', 'lastLoginAt', 'createdAt', 'updatedAt']
            });

            if (!user) {
                throw new Error('User not found');
            }

            return {
                success: true,
                message: 'User retrieved successfully',
                data: {
                    ...user,
                    role: user.roleMapping?.role?.name || 'User'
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

            delete updateData.password;
            delete updateData.id;

            Object.assign(user, updateData);
            const savedUser = await this.userRepository.save(user);

            const updatedUser = await this.userRepository.findOne({ 
                where: { id },
                select: ['id', 'username', 'firstName', 'lastName', 'email', 'emailVerified', 'active', 'lastLoginAt', 'createdAt', 'updatedAt']
            });

            return {
                success: true,
                message: 'User updated successfully',
                data: updatedUser,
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

            user.isDeleted = true;
            await this.userRepository.save(user);

            return {
                success: true,
                message: 'User soft-deleted successfully',
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error deleting user: ${error.message}`);
        }
    }
}