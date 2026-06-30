// src/products/entities/product.entity.ts

import { ApplicationEntity } from 'src/applications/application.entity';
import { CategoryEntity } from 'src/category/entity';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';

@Entity('products')
export class ProductEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'name_ru', type: 'varchar', length: 255, nullable: true })
  nameRu!: string | null;

  @Column({ name: 'name_uz', type: 'varchar', length: 255, nullable: true })
  nameUz!: string | null;

  @Column()
  photo!: string;

  @ManyToOne(() => CategoryEntity, (category) => category.products)
  category!: CategoryEntity;

  @OneToMany(() => ApplicationEntity, (application) => application.product)
  applications!: ApplicationEntity[];

  @Column('int')
  price!: number;

  @Column({ default: true })
  isActive!: boolean;

  @Column()
  article!: string;
}
