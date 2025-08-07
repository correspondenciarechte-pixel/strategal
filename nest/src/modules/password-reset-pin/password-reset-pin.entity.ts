import { Entity, BaseEntity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('password_reset_pins')
export class PasswordResetPin extends BaseEntity {
    @PrimaryGeneratedColumn('increment')
    id: number;
  
    @Column({ type: 'varchar', length: 6, nullable: false, comment: '4-6 digit PIN for password reset' })
    pin: string;

    @Column({ type: 'varchar', length: 255, nullable: false, comment: 'User email address' })
    email: string;

    @Column({ type: 'datetime', nullable: false, comment: 'PIN expiration date and time' })
    expDate: string;

    @CreateDateColumn({ comment: 'PIN creation timestamp' })
    createdAt: Date;
}
