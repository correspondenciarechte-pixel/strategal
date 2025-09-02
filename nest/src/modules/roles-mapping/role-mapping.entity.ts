import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, OneToOne, ManyToOne, JoinColumn } from 'typeorm';
import { Role } from '../role/role.entity';
import { User } from '../users/users.entity';

@Entity('role_mapping')
export class RoleMapping extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;

    // ✅ Jarabesoft Standard: Store actual role name for quick access
    @Column({ name: 'principalType', length: 50, comment: 'Role name (SuperAdmin, Admin, User, etc.)' })
    principalType: string;

    // ✅ Relationships
    @OneToOne(() => User)
    @JoinColumn({ name: 'userId' })
    user: User;

    @ManyToOne(() => Role)
    @JoinColumn({ name: 'roleId' })
    role: Role;
}
