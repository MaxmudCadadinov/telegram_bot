import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity('admins')
export class AdminEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @Column({ unique: true })
  login!: string;

  @Column()
  password!: string;

  @Column({ type: 'text', nullable: true })
  refresh_token!: string | null;
}
