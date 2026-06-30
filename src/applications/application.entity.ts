import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ProductEntity } from 'src/products/entity';
import { OrderStatus } from './enums';

@Entity('applications')
export class ApplicationEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => ProductEntity, (product) => product.applications, {
    eager: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product!: ProductEntity;

  @Column({ type: 'varchar', length: 50 })
  telegramId!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  telegramUsername!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  telegramFirstName!: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  telegramLastName!: string | null;

  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.NEW,
  })
  status!: OrderStatus;

  @Column({ type: 'text', nullable: true })
  comment!: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt!: Date;
  
  @Column({ type: 'varchar', length: 13, nullable: false })
  telephone!: string;
}




