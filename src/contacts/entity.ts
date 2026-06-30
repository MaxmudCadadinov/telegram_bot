import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('contacts')
export class Contact {
    @PrimaryGeneratedColumn()
    id!: number;

    @Column({ type: 'varchar', length: 255 })
    position!: string;

    @Column({ type: 'varchar', length: 255 })
    name!: string;

    @Column({ name: 'phone_number', type: 'varchar', length: 32 })
    phoneNumber!: string;

    @Column({ name: 'photo_name', type: 'varchar', length: 2048, nullable: true })
    photoName!: string | null;
}
