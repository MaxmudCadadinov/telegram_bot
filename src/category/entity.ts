import { ProductEntity } from 'src/products/entity';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';

@Entity('category')
export class CategoryEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'name_ru', type: 'varchar', length: 255, nullable: true })
  nameRu!: string | null;

  @Column({ name: 'name_uz', type: 'varchar', length: 255, nullable: true })
  nameUz!: string | null;

  @OneToMany(() => ProductEntity, (product) => product.category)
  products!: ProductEntity[];

  @Column({ default: true })
  isVisibleOnSite!: boolean;
}
