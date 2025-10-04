// backend/src/users/users.service.ts
import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PasswordUtils } from '../common/utils/password.utils';
import { PaginationService } from '../common/services/pagination.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private paginationService: PaginationService,
  ) {}

  async create(createUserDto: CreateUserDto) {
    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: createUserDto.email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password
    const hashedPassword = await PasswordUtils.hashPassword(createUserDto.password);

    // Create user
    const user = await this.prisma.user.create({
      data: {
        ...createUserDto,
        password: hashedPassword,
        emailVerified: createUserDto.role === UserRole.ADMIN, // Auto-verify admin emails
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        address: true,
        emailVerified: true,
        createdAt: true,
      },
    });

    return user;
  }

  async findAll(options: { page: number; limit: number; filters: any; sort: string }) {
    const where = this.buildWhereClause(options.filters);
    
    return this.paginationService.paginate(
      this.prisma.user,
      where,
      options,
      {
        ownedStores: {
          include: {
            store: {
              include: {
                ratings: true,
              },
            },
          },
        },
        ratings: true,
      }
    );
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        ownedStores: {
          include: {
            store: {
              include: {
                ratings: {
                  include: {
                    user: {
                      select: { name: true, email: true },
                    },
                  },
                },
              },
            },
          },
        },
        ratings: {
          include: {
            store: {
              select: { name: true, address: true },
            },
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {
    // Check if user exists
    const existingUser = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    // If email is being updated, check for duplicates
    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      const emailExists = await this.prisma.user.findUnique({
        where: { email: updateUserDto.email },
      });

      if (emailExists) {
        throw new ConflictException('Email already in use');
      }
    }

    return this.prisma.user.update({
      where: { id },
      data: updateUserDto,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        address: true,
        emailVerified: true,
        updatedAt: true,
      },
    });
  }

  async remove(id: string) {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.delete({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
      },
    });
  }

  async verifyEmail(email: string) {
    return this.prisma.user.update({
      where: { email },
      data: {
        emailVerified: true,
        verificationToken: null,
      },
    });
  }

  async getDashboardStats() {
    const [
      totalUsers,
      totalStores,
      totalRatings,
      recentUsers,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.store.count(),
      this.prisma.rating.count(),
      this.prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { 
          id: true,
          name: true, 
          email: true, 
          createdAt: true, 
          role: true 
        },
      }),
    ]);

    const userDistribution = await this.getUserRoleDistribution();

    return {
      totalUsers,
      totalStores,
      totalRatings,
      recentUsers,
      userDistribution,
    };
  }

  private async getUserRoleDistribution() {
    const result = await this.prisma.user.groupBy({
      by: ['role'],
      _count: true,
    });

    return result.reduce((acc, item) => {
      acc[item.role] = item._count;
      return acc;
    }, {} as Record<string, number>);
  }

  private buildWhereClause(filters: any) {
    const where: any = {};

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { address: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.email) {
      where.email = { contains: filters.email, mode: 'insensitive' };
    }

    if (filters.role) {
      where.role = filters.role;
    }

    return where;
  }

  async exportUsers(filters: any, res: any) {
    // Placeholder for export logic
    return 'Users export not yet implemented.';
  }

  async getUserStores(userId: string) {
    const userStores = await this.prisma.storeOwner.findMany({
      where: { userId },
      include: {
        store: true,
      },
    });
    return userStores.map(us => us.store);
  }
}