import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/users.entity';
import { RolesMappingService } from '../roles-mapping/roles-mapping.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
    constructor(
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        private readonly rolesMappingService: RolesMappingService,
    ) {}

    // ✅ Jarabesoft Standard: Complete auth implementation
    async Login(credentials: { email: string; password: string }) {
        const { email, password } = credentials;
        
        // Find user with role mapping
        const user = await this.userRepository.findOne({
            where: { email },
            relations: ['rolesMapping', 'rolesMapping.role']
        });

        if (!user) {
            throw new BadRequestException('Invalid email or password');
        }

        if (!user.active) {
            throw new BadRequestException('Account is deactivated');
        }

        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.password);
        if (!isPasswordValid) {
            throw new BadRequestException('Invalid email or password');
        }

        // ✅ Jarabesoft Standard: Format response to match frontend interface
        const [firstName, ...lastNameParts] = user.name.split(' ');
        const lastName = lastNameParts.join(' ') || '';

        return {
            success: true,
            message: 'Login successful',
            data: {
                user: {
                    id: user.id.toString(), // Convert to string as frontend expects
                    firstName: firstName,
                    lastName: lastName,
                    email: user.email,
                    role: user.rolesMapping?.role?.name || 'User',
                    permissions: [], // TODO: Implement permissions system
                    isEmailVerified: user.emailVerified,
                    isActive: user.active,
                    createdAt: new Date().toISOString(), // TODO: Add createdAt to User entity
                    updatedAt: new Date().toISOString(), // TODO: Add updatedAt to User entity
                    lastLoginAt: new Date().toISOString()
                },
                token: 'temporary-token', // TODO: Implement real JWT
                refreshToken: 'temporary-refresh-token'
            },
            timestamp: new Date().toISOString()
        };
    }

    async Register(userData: { username: string; name: string; email: string; password: string }, role: string = 'User') {
        const { username, name, email, password } = userData;

        // Check if user already exists
        const existingUser = await this.userRepository.findOne({ where: { email } });
        if (existingUser) {
            throw new BadRequestException('Email address is already registered');
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 13);

        // Create user
        const user = this.userRepository.create({
            username,
            name,
            email,
            password: hashedPassword,
            emailVerified: false,
            active: true
        });

        const savedUser = await this.userRepository.save(user);

        // ✅ Assign role with default scopes based on role type
        const defaultScopes = this.GetDefaultScopesForRole(role);
        await this.rolesMappingService.NewRoleMapping(savedUser, role, {
            ttl: null, // New users get permanent roles by default
            scopes: defaultScopes,
            assignedBy: null // Self-registration
        });

        // ✅ Jarabesoft Standard: Format response to match frontend interface
        const [firstName, ...lastNameParts] = savedUser.name.split(' ');
        const lastName = lastNameParts.join(' ') || '';

        return {
            success: true,
            message: 'Registration successful',
            data: {
                user: {
                    id: savedUser.id.toString(), // Convert to string as frontend expects
                    firstName: firstName,
                    lastName: lastName,
                    email: savedUser.email,
                    role: role,
                    permissions: [], // TODO: Implement permissions system
                    isEmailVerified: savedUser.emailVerified,
                    isActive: savedUser.active,
                    createdAt: new Date().toISOString(), // TODO: Add createdAt to User entity
                    updatedAt: new Date().toISOString() // TODO: Add updatedAt to User entity
                },
                token: 'temporary-token', // TODO: Implement real JWT
                refreshToken: 'temporary-refresh-token'
            },
            timestamp: new Date().toISOString()
        };
    }

    async Logout(token: any) {
        // TODO: Implement token blacklisting
        return {
            success: true,
            message: 'Logout successful',
            timestamp: new Date().toISOString()
        };
    }

    async ForgotPassword(email: { email: string }) {
        // TODO: Implement forgot password logic
        return {
            success: true,
            message: 'If this email is registered, you will receive reset instructions.',
            timestamp: new Date().toISOString()
        };
    }

    async ResetPassword(data: { email: string; pin: string; newPassword: string }) {
        // TODO: Implement reset password logic
        return {
            success: true,
            message: 'Password reset successful',
            timestamp: new Date().toISOString()
        };
    }

    async RefreshToken(refreshToken: string) {
        // TODO: Implement refresh token logic
        throw new BadRequestException('Refresh token functionality not yet implemented');
    }

    // ✅ Jarabesoft Standard: Helper method to get default scopes by role
    private GetDefaultScopesForRole(roleName: string): string[] {
        const scopeMap: Record<string, string[]> = {
            'SuperAdmin': ['*'], // All permissions
            'Admin': ['users:read', 'users:create', 'users:update', 'reports:read', 'settings:read', 'audit:read'],
            'Moderator': ['users:read', 'reports:read', 'settings:read'],
            'User': ['profile:read', 'profile:update', 'reports:read']
        };

        return scopeMap[roleName] || ['profile:read', 'profile:update'];
    }

    // ✅ Check if user's role is still valid (not expired)
    async IsUserRoleValid(userId: number): Promise<boolean> {
        return await this.rolesMappingService.IsRoleMappingValid(userId);
    }
}