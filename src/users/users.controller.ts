import { Controller } from '@nestjs/common';
import { AdminService } from './users.service';

@Controller('users')
export class UsersController {
  constructor(private readonly adminService: AdminService) {}
}
