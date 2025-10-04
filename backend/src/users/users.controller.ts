// backend/src/users/users.controller.ts
import { 
  Controller, 
  Get, 
  Post, 
  Body, 
  Patch, 
  Param, 
  Query, 
  UseGuards, 
  Delete,
  Res 
} from '@nestjs/common';
import { UsersService } from '@users/users.service';
import { CreateUserDto } from '@users/dto/create-user.dto';
import { UpdateUserDto } from '@users/dto/update-user.dto';
import { JwtAuthGuard } from '@auth/guards/jwt-auth.guard';
import { RolesGuard } from '@auth/guards/roles.guard';
import { Roles } from '@auth/decorators/roles.decorator';
import { UserRole } from '@users/entities/user.entity';
import { Response } from 'express';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post()
  @Roles(UserRole.ADMIN)
  async create(@Body() createUserDto: CreateUserDto) {
    return this.usersService.create(createUserDto);
  }

  @Get()
  @Roles(UserRole.ADMIN)
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search: string,
    @Query('role') role: UserRole,
    @Query('sort') sort: string = 'name:asc'
  ) {
    const filters = { search, role };
    return this.usersService.findAll({ page, limit, filters, sort });
  }

  @Get('dashboard')
  @Roles(UserRole.ADMIN)
  async getDashboardStats() {
    return this.usersService.getDashboardStats();
  }

  @Get('export')
  @Roles(UserRole.ADMIN)
  async exportUsers(@Query() filters: any, @Res() res: Response) {
    return this.usersService.exportUsers(filters, res);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  async findOne(@Param('id') id: string) {
    return this.usersService.findById(id);
  }

  @Patch(':id')
  @Roles(UserRole.ADMIN)
  async update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    return this.usersService.update(id, updateUserDto);
  }

  @Delete(':id')
  @Roles(UserRole.ADMIN)
  async remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }

  @Get(':id/stores')
  @Roles(UserRole.ADMIN)
  async getUserStores(@Param('id') id: string) {
    return this.usersService.getUserStores(id);
  }
}