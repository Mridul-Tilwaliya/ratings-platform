// backend/src/stores/stores.service.ts
import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class StoresService {
  constructor(private prisma: PrismaService) {}

  async createStore(createStoreDto: any, ownerId?: string) {
    const store = await this.prisma.store.create({
      data: {
        name: createStoreDto.name,
        email: createStoreDto.email,
        address: createStoreDto.address,
      },
    });

    // If owner is specified, create ownership relationship
    if (ownerId) {
      await this.prisma.storeOwner.create({
        data: {
          userId: ownerId,
          storeId: store.id,
        },
      });
    }

    return store;
  }

async getStoresByOwner(ownerId: string) {
  const storeOwners = await this.prisma.storeOwner.findMany({
    where: { userId: ownerId },
    include: {
      store: {
        include: {
          ratings: {
            include: {
              user: {
                select: { name: true, email: true }
              }
            }
          },
          _count: {
            select: { ratings: true }
          }
        }
      }
    }
  });

  return storeOwners.map(so => ({
    ...so.store,
    averageRating: this.calculateAverageRating(so.store.ratings),
    totalRatings: so.store._count.ratings,
    ownerSince: so.createdAt
  }));
}

async validateStoreOwnership(userId: string, storeId: string): Promise<boolean> {
  const ownership = await this.prisma.storeOwner.findFirst({
    where: {
      userId,
      storeId
    }
  });
  return !!ownership;
}

  async getStoresWithRatings(filters: any) {
    const where: any = {};

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.address) {
      where.address = { contains: filters.address, mode: 'insensitive' };
    }

    const stores = await this.prisma.store.findMany({
      where,
      include: {
        ratings: {
          include: {
            user: {
              select: { name: true, email: true }
            }
          }
        },
        owners: {
          include: {
            user: {
              select: { name: true, email: true }
            }
          }
        }
      },
      orderBy: this.getOrderBy(filters.sort),
    });

    return stores.map((store: any) => ({
      ...store,
      averageRating: this.calculateAverageRating(store.ratings),
      ownerCount: store.owners.length,
    }));
  }

  async searchStores(query: string, limit: number) {
    return this.prisma.store.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: 'insensitive' } },
          { address: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: limit,
    });
  }

  async getStoreStats() {
    const totalStores = await this.prisma.store.count();
    // You can add more statistics here if needed
    return { totalStores };
  }

  async findById(id: string) {
    const store = await this.prisma.store.findUnique({
      where: { id },
      include: {
        ratings: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
        owners: {
          include: {
            user: { select: { name: true, email: true } },
          },
        },
      },
    });

    if (!store) {
      throw new NotFoundException(`Store with ID ${id} not found`);
    }

    return {
      ...store,
      averageRating: this.calculateAverageRating(store.ratings),
      ownerCount: store.owners.length,
    };
  }

  private calculateAverageRating(ratings: any[]) {
    if (ratings.length === 0) return 0;
    const sum = ratings.reduce((acc, rating) => acc + rating.rating, 0);
    return Math.round((sum / ratings.length) * 10) / 10;
  }

  private getOrderBy(sort: string) {
    const orderBy: any = {};
    if (sort) {
      const [field, direction] = sort.split(':');
      orderBy[field] = direction || 'asc';
    }
    return orderBy;
  }

  async update(id: string, updateStoreDto: any) {
    const existingStore = await this.prisma.store.findUnique({
      where: { id },
    });

    if (!existingStore) {
      throw new NotFoundException('Store not found');
    }

    return this.prisma.store.update({
      where: { id },
      data: updateStoreDto,
    });
  }

  async addStoreOwner(storeId: string, userId: string) {
    const existingStore = await this.prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!existingStore) {
      throw new NotFoundException('Store not found');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      throw new NotFoundException('User not found');
    }

    try {
      return await this.prisma.storeOwner.create({
        data: {
          storeId,
          userId,
        },
      });
    } catch (error) {
      throw new BadRequestException('User is already an owner of this store');
    }
  }

  async removeStoreOwner(storeId: string, ownerId: string) {
    const existingOwnership = await this.prisma.storeOwner.findUnique({
      where: {
        userId_storeId: {
          userId: ownerId,
          storeId: storeId,
        },
      },
    });

    if (!existingOwnership) {
      throw new NotFoundException('Store owner not found for this store');
    }

    return this.prisma.storeOwner.delete({
      where: {
        userId_storeId: {
          userId: ownerId,
          storeId: storeId,
        },
      },
    });
  }

  async remove(id: string) {
    const existingStore = await this.prisma.store.findUnique({
      where: { id },
    });

    if (!existingStore) {
      throw new NotFoundException('Store not found');
    }

    return this.prisma.store.delete({
      where: { id },
    });
  }
}