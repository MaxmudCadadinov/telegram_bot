import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AdminEntity } from './adminEntity';

@Injectable()
export class AdminService {
  private static readonly BCRYPT_HASH_PATTERN =
    /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

  constructor(
    @InjectRepository(AdminEntity)
    private readonly adminRepo: Repository<AdminEntity>,
  ) {}

  private async prepareAdminData(data: Partial<AdminEntity>) {
    if (
      typeof data.password === 'string' &&
      data.password &&
      !AdminService.BCRYPT_HASH_PATTERN.test(data.password)
    ) {
      data.password = await bcrypt.hash(data.password, 12);
    }

    return data;
  }

  findAll() {
    return this.adminRepo.find();
  }

  findOne(id: number) {
    return this.adminRepo.findOne({
      where: { id },
    });
  }

  findByLogin(login: string) {
    return this.adminRepo.findOne({
      where: { login },
    });
  }

  async create(data: Partial<AdminEntity>) {
    const preparedData = await this.prepareAdminData({ ...data });
    const admin = this.adminRepo.create(preparedData);
    return this.adminRepo.save(admin);
  }

  async update(id: number, data: Partial<AdminEntity>) {
    const preparedData = await this.prepareAdminData({ ...data });
    await this.adminRepo.update(id, preparedData);
    return this.findOne(id);
  }

  async remove(id: number) {
    const admin = await this.findOne(id);
    if (!admin) return null;

    await this.adminRepo.remove(admin);
    return admin;
  }
}
