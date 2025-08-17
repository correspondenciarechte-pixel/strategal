import { NestFactory } from '@nestjs/core';
import { UsersService } from './users.service';
import { AppModule } from '../../app.module';
import { Repository } from 'typeorm';
import { Role } from '../roles/roles.entity';
import { User } from './users.entity';
import { RolesMapping } from '../roles-mapping/roles-mapping.entity';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';

async function seed() {
    try {
        console.log('🌱 Starting database seeding...');
        
        const app = await NestFactory.createApplicationContext(AppModule);
        
        const rolesRepository = app.get<Repository<Role>>(getRepositoryToken(Role));
        const usersRepository = app.get<Repository<User>>(getRepositoryToken(User));
        const rolesMappingRepository = app.get<Repository<RolesMapping>>(getRepositoryToken(RolesMapping));
        
        // ✅ 1. Create Roles
        console.log('📋 Creating roles...');
        const roles = [
            { name: 'SuperAdmin', description: 'Full system access with all permissions' },
            { name: 'Admin', description: 'Administrative access with limited permissions' },
            { name: 'User', description: 'Standard user access' },
            { name: 'Moderator', description: 'Content moderation capabilities' }
        ];

        const createdRoles = [];
        for (const roleData of roles) {
            const existingRole = await rolesRepository.findOne({ where: { name: roleData.name } });
            if (!existingRole) {
                const role = rolesRepository.create(roleData);
                const savedRole = await rolesRepository.save(role);
                createdRoles.push(savedRole);
                console.log(`   ✅ Created role: ${roleData.name}`);
            } else {
                createdRoles.push(existingRole);
                console.log(`   ⚠️ Role already exists: ${roleData.name}`);
            }
        }

        // ✅ 2. Create Users
        console.log('👥 Creating users...');
        const users = [
            {
                username: 'superadmin',
                firstName: 'Super',
                lastName: 'Administrator',
                email: 'superadmin@authtemplate.com',
                password: 'SuperAdmin123!',
                emailVerified: true,
                active: true,
                roleName: 'SuperAdmin'
            },
            {
                username: 'admin',
                firstName: 'System',
                lastName: 'Administrator',
                email: 'admin@authtemplate.com',
                password: 'Admin123!',
                emailVerified: true,
                active: true,
                roleName: 'Admin'
            },
            {
                username: 'moderator',
                firstName: 'Content',
                lastName: 'Moderator',
                email: 'moderator@authtemplate.com',
                password: 'Moderator123!',
                emailVerified: true,
                active: true,
                roleName: 'Moderator'
            },
            {
                username: 'user1',
                firstName: 'John',
                lastName: 'Doe',
                email: 'john.doe@authtemplate.com',
                password: 'User123!',
                emailVerified: true,
                active: true,
                roleName: 'User'
            },
            {
                username: 'user2',
                firstName: 'Jane',
                lastName: 'Smith',
                email: 'jane.smith@authtemplate.com',
                password: 'User123!',
                emailVerified: false,
                active: true,
                roleName: 'User'
            }
        ];

        for (const userData of users) {
            const existingUser = await usersRepository.findOne({ where: { email: userData.email } });
            const { roleName, ...userDataWithoutRole } = userData;
            const role = createdRoles.find(r => r.name === roleName);
            
            if (!existingUser) {
                // ✅ Create new user
                const hashedPassword = await bcrypt.hash(userData.password, 13);
                
                const user = usersRepository.create({
                    ...userDataWithoutRole,
                    password: hashedPassword
                });
                
                const savedUser = await usersRepository.save(user);
                
                // ✅ Create Role Mapping with correct principalType
                if (role) {
                    const roleMapping = rolesMappingRepository.create({
                        principalType: role.name, // ✅ Store actual role name
                        user: savedUser,
                        role: role
                    });
                    await rolesMappingRepository.save(roleMapping);
                }
                
                console.log(`   ✅ Created user: ${userData.username} (${userData.email}) with role: ${roleName}`);
            } else {
                // ✅ User exists, but ensure role mapping is correct
                console.log(`   ⚠️ User already exists: ${userData.email}`);
                
                if (role) {
                    // Check if role mapping exists
                    let roleMapping = await rolesMappingRepository.findOne({
                        where: { user: { id: existingUser.id } },
                        relations: ['user', 'role']
                    });
                    
                    if (!roleMapping) {
                        // Create missing role mapping
                        roleMapping = rolesMappingRepository.create({
                            principalType: role.name,
                            user: existingUser,
                            role: role
                        });
                        await rolesMappingRepository.save(roleMapping);
                        console.log(`   🔧 Created missing role mapping: ${userData.email} → ${roleName}`);
                    } else if (roleMapping.principalType !== role.name || roleMapping.role.id !== role.id) {
                        // Update incorrect role mapping
                        roleMapping.principalType = role.name;
                        roleMapping.role = role;
                        await rolesMappingRepository.save(roleMapping);
                        console.log(`   🔄 Updated role mapping: ${userData.email} → ${roleName}`);
                    } else {
                        console.log(`   ✅ Role mapping correct: ${userData.email} → ${roleName}`);
                    }
                }
            }
        }

        console.log('🎉 Database seeding completed successfully!');
        console.log('');
        console.log('📝 Created accounts:');
        console.log('   SuperAdmin: superadmin@authtemplate.com / SuperAdmin123!');
        console.log('   Admin:      admin@authtemplate.com / Admin123!');
        console.log('   Moderator:  moderator@authtemplate.com / Moderator123!');
        console.log('   User 1:     john.doe@authtemplate.com / User123!');
        console.log('   User 2:     jane.smith@authtemplate.com / User123!');
        
        await app.close();
    } catch (err) {
        console.error('❌ Error during database seeding:', err);
        process.exit(1);
    }
}

seed();
