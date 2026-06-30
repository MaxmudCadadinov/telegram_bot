import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Contact } from './entity';
import { CreateContactDto } from './create_contacts_dto';
import { UpdateContactDto } from './update_contacts_dto';

@Injectable()
export class ContactsService {
  constructor(
    @InjectRepository(Contact)
    private readonly contactsRepository: Repository<Contact>,
  ) {}

  async create(dto: CreateContactDto) {
    const contact = this.contactsRepository.create({
      ...dto,
      photoName: this.normalizePhotoName(dto.photoName),
    });

    return this.contactsRepository.save(contact);
  }

  async findAll(): Promise<Contact[]> {
    return this.contactsRepository.find({
      order: { id: 'DESC' },
    });
  }

  async update(id: number, dto: UpdateContactDto): Promise<Contact> {
    const contact = await this.contactsRepository.findOneBy({ id });

    if (!contact) {
      throw new NotFoundException(`Contact with id ${id} not found`);
    }

    Object.assign(contact, dto);

    if (dto.photoName !== undefined) {
      contact.photoName = this.normalizePhotoName(dto.photoName);
    }

    return this.contactsRepository.save(contact);
  }

  async remove(id: number): Promise<{ message: string }> {
    const contact = await this.contactsRepository.findOneBy({ id });

    if (!contact) {
      throw new NotFoundException(`Contact with id ${id} not found`);
    }

    await this.contactsRepository.remove(contact);
    return { message: 'Contact deleted successfully' };
  }

  private normalizePhotoName(value?: string | null) {
    const normalizedValue = value?.trim();
    return normalizedValue ? normalizedValue : null;
  }
}
