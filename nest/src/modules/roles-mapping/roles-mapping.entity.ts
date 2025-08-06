import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToOne, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Role } from '../roles/roles.entity';
import { User } from '../users/users.entity';

@Entity('roles_mapping')
export class RolesMapping extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;

    // ✅ Jarabesoft Standard: Store actual role name, not "USER"
    @Column({ name: 'principalType', length: 50, comment: 'Role name (SuperAdmin, Admin, User, etc.)' })
    principalType: string;

    // ✅ TTL (Time to Live) for role expiration in seconds
    @Column({ name: 'ttl', type: 'int', nullable: true, comment: 'Role expiration time in seconds (null = never expires)' })
    ttl: number | null;

    // ✅ Scopes: JSON array of permission scopes for granular access control
    @Column({ name: 'scopes', type: 'json', nullable: true, comment: 'Permission scopes array for granular access control' })
    scopes: string[] | null;

    // ✅ Additional fields for audit and control
    @Column({ name: 'isActive', type: 'boolean', default: true, comment: 'Role mapping active status' })
    isActive: boolean;

    @Column({ name: 'assignedBy', type: 'int', nullable: true, comment: 'User ID who assigned this role' })
    assignedBy: number | null;

    @CreateDateColumn({ name: 'createdAt', comment: 'Role assignment creation timestamp' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updatedAt', comment: 'Role assignment last update timestamp' })
    updatedAt: Date;

    // ✅ Expiration date calculated from TTL
    @Column({ name: 'expiresAt', type: 'datetime', nullable: true, comment: 'Role expiration datetime (null = never expires)' })
    expiresAt: Date | null;

    // ✅ Relationships
    @OneToOne(() => User)
    @JoinColumn({ name: 'userId' })
    user: User;

    @ManyToOne(() => Role)
    @JoinColumn({ name: 'roleId' })
    role: Role;
}
