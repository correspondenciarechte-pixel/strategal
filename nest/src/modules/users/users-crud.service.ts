import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { User } from './users.entity';
import { CaseFile } from '../case-file/case-file.entity';
import { PaginateUsersDto } from './dto/paginate-users.dto';

@Injectable()
export class UsersCrudService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(CaseFile)
        private readonly caseFileRepository: Repository<CaseFile>,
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

    async GetUsersPaginated(filters: PaginateUsersDto): Promise<any> {
        try {
            const queryBuilder = this.userRepository.createQueryBuilder('user')
                .leftJoinAndSelect('user.roleMapping', 'roleMapping')
                .leftJoinAndSelect('roleMapping.role', 'role')
                .where('user.isDeleted = :isDeleted', { isDeleted: false });

            if (filters.search && filters.search.trim()) {
                queryBuilder.andWhere(
                    '(LOWER(user.firstName) LIKE LOWER(:search) OR LOWER(user.lastName) LIKE LOWER(:search) OR LOWER(user.email) LIKE LOWER(:search))',
                    { search: `%${filters.search.trim()}%` }
                );
            }

            if (filters.role) {
                queryBuilder.andWhere('role.name = :role', { role: filters.role });
            }

            if (filters.active !== undefined) {
                queryBuilder.andWhere('user.active = :active', { active: filters.active });
            }

            const allowedSortFields = ['createdAt', 'updatedAt', 'firstName', 'lastName', 'email'];
            const sortBy = allowedSortFields.includes(filters.sortBy) ? filters.sortBy : 'createdAt';
            const sortOrder = filters.sortOrder || 'DESC';

            queryBuilder.orderBy(`user.${sortBy}`, sortOrder);

            const page = filters.page || 1;
            const limit = filters.limit || 10;
            const offset = (page - 1) * limit;

            queryBuilder
                .select([
                    'user.id',
                    'user.username',
                    'user.firstName',
                    'user.lastName',
                    'user.email',
                    'user.emailVerified',
                    'user.active',
                    'user.lastLoginAt',
                    'user.createdAt',
                    'user.updatedAt',
                    'roleMapping.id',
                    'role.id',
                    'role.name'
                ])
                .skip(offset)
                .take(limit);

            const [users, total] = await queryBuilder.getManyAndCount();

            const totalPages = Math.ceil(total / limit);

            return {
                success: true,
                message: 'Users retrieved successfully',
                data: users.map(user => ({
                    id: user.id,
                    username: user.username,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    emailVerified: user.emailVerified,
                    active: user.active,
                    lastLoginAt: user.lastLoginAt,
                    createdAt: user.createdAt,
                    updatedAt: user.updatedAt,
                    role: user.roleMapping?.role?.name || 'User'
                })),
                meta: {
                    totalItems: total,
                    totalPages: totalPages,
                    currentPage: page,
                    itemsPerPage: limit
                },
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error retrieving paginated users: ${error.message}`);
        }
    }

    async SearchUsersByCaseFile(caseFileId: number, searchTerm?: string, limit: number = 20): Promise<any> {
        try {
            const caseFile = await this.caseFileRepository.findOne({
                where: { id: caseFileId },
                relations: ['users', 'users.roleMapping', 'users.roleMapping.role']
            });

            if (!caseFile) {
                throw new Error(`CaseFile with ID ${caseFileId} not found`);
            }

            let users = caseFile.users || [];

            // Filtrar usuarios eliminados
            users = users.filter(user => !user.isDeleted);

            // Filtrar por término de búsqueda si se proporciona
            if (searchTerm && searchTerm.trim()) {
                const searchPattern = searchTerm.toLowerCase();
                users = users.filter(user => 
                    user.firstName?.toLowerCase().includes(searchPattern) ||
                    user.lastName?.toLowerCase().includes(searchPattern) ||
                    user.email?.toLowerCase().includes(searchPattern)
                );
            }

            // Limitar resultados
            users = users.slice(0, limit);

            // Ordenar por nombre
            users.sort((a, b) => {
                const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
                const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
                return nameA.localeCompare(nameB);
            });

            return {
                success: true,
                message: 'Users assigned to case file retrieved successfully',
                data: users.map(user => ({
                    id: user.id,
                    username: user.username,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    emailVerified: user.emailVerified,
                    active: user.active,
                    lastLoginAt: user.lastLoginAt,
                    createdAt: user.createdAt,
                    updatedAt: user.updatedAt,
                    role: user.roleMapping?.role?.name || 'User'
                })),
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            throw new Error(`Error searching users by case file: ${error.message}`);
        }
    }
}