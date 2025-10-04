// backend/src/ratings/ratings.service.ts
import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StoresService } from '../stores/stores.service';
import { UsersService } from '../users/users.service';
import { EmailService } from '../email/email.service';
import { CreateRatingDto } from './dto/create-rating.dto';
import { UpdateRatingDto } from './dto/update-rating.dto';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class RatingsService {
  constructor(
    private prisma: PrismaService,
    private storesService: StoresService,
    private usersService: UsersService,
    private emailService: EmailService,
    private configService: ConfigService,
  ) {}

  async submitRating(userId: string, storeId: string, rating: number, comment?: string) {
    // Validate store exists
    const store = await this.prisma.store.findUnique({
      where: { id: storeId },
      include: { owners: true },
    });

    if (!store) {
      throw new NotFoundException('Store not found');
    }

    // Check if user is trying to rate their own store
    const isStoreOwner = store.owners.some(owner => owner.userId === userId);
    if (isStoreOwner) {
      throw new ForbiddenException('You cannot rate your own store');
    }

    // Check for existing rating
    const existingRating = await this.prisma.rating.findUnique({
      where: { userId_storeId: { userId, storeId } },
    });

    if (existingRating) {
      // Update existing rating
      return this.prisma.rating.update({
        where: { id: existingRating.id },
        data: { 
          rating, 
          comment,
          updatedAt: new Date(),
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          store: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });
    }

    // Create new rating
    const newRating = await this.prisma.rating.create({
      data: {
        userId,
        storeId,
        rating,
        comment,
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        store: {
          include: {
            owners: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Notify store owners about new rating
    await this.notifyStoreOwners(newRating);

    return newRating;
  }

  private async notifyStoreOwners(rating: any) {
    try {
      const storeOwners = rating.store.owners;
      const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
      const storeUrl = `${frontendUrl}/store/${rating.store.id}`;
      
      for (const owner of storeOwners) {
        await this.emailService.sendRatingNotification({
          ownerEmail: owner.user.email,
          ownerName: owner.user.name,
          storeName: rating.store.name,
          rating: rating.rating,
          comment: rating.comment,
          customerName: rating.user.name,
          storeUrl: storeUrl,
        });
      }
    } catch (error) {
      console.error('Error sending rating notifications:', error);
      // Don't throw error - notification failure shouldn't break rating submission
    }
  }

  async getUserRatings(userId: string) {
    const ratings = await this.prisma.rating.findMany({
      where: { userId },
      include: {
        store: {
          select: {
            id: true,
            name: true,
            address: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return ratings;
  }

  async getStoreRatings(storeId: string, options: { page: number; limit: number }) {
    const where = { storeId };
    const skip = (options.page - 1) * options.limit;

    const [ratings, total] = await Promise.all([
      this.prisma.rating.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              address: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: options.limit,
      }),
      this.prisma.rating.count({ where }),
    ]);

    return {
      data: ratings,
      meta: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.ceil(total / options.limit),
      },
    };
  }

  async getStoreRatingsWithUsers(storeId: string, options: { page: number; limit: number }) {
    return this.getStoreRatings(storeId, options);
  }

  async getStoreOwnerDashboard(storeOwnerId: string) {
    // Get all stores owned by this user
    const storeOwnerships = await this.prisma.storeOwner.findMany({
      where: { userId: storeOwnerId },
      include: {
        store: {
          include: {
            ratings: {
              include: {
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    address: true,
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              take: 10, // Recent ratings
            },
            _count: {
              select: { ratings: true },
            },
          },
        },
      },
    });

    const stores = storeOwnerships.map(ownership => {
      const store = ownership.store;
      const ratings = store.ratings;
      const averageRating = this.calculateAverageRating(ratings);

      return {
        id: store.id,
        name: store.name,
        email: store.email,
        address: store.address,
        averageRating,
        totalRatings: store._count.ratings,
        ownerSince: ownership.createdAt,
        recentRatings: ratings,
      };
    });

    // Calculate overall stats
    const totalStores = stores.length;
    const totalRatings = stores.reduce((sum, store) => sum + store.totalRatings, 0);
    const averageRating = totalStores > 0 
      ? stores.reduce((sum, store) => sum + store.averageRating, 0) / totalStores 
      : 0;

    // Get all recent ratings across all stores
    const allRecentRatings = stores.flatMap(store => 
      store.recentRatings.map(rating => ({
        ...rating,
        storeId: store.id,
        storeName: store.name,
      }))
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 20); // Top 20 recent ratings

    return {
      totalStores,
      totalRatings,
      averageRating: Number(averageRating.toFixed(1)),
      stores,
      recentRatings: allRecentRatings,
    };
  }

  async getStoreRatingAnalytics(storeId: string) {
    const ratings = await this.prisma.rating.findMany({
      where: { storeId },
      select: { rating: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });

    if (ratings.length === 0) {
      return {
        storeId,
        totalRatings: 0,
        averageRating: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        trend: [],
        summary: 'No ratings yet',
      };
    }

    // Calculate rating distribution
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    ratings.forEach(rating => {
      if (rating.rating >= 1 && rating.rating <= 5) {
        distribution[rating.rating as keyof typeof distribution]++;
      }
    });

    // Calculate average rating
    const averageRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;

    // Calculate monthly trend
    const monthlyTrend = this.calculateMonthlyTrend(ratings);

    return {
      storeId,
      totalRatings: ratings.length,
      averageRating: Number(averageRating.toFixed(2)),
      ratingDistribution: distribution,
      trend: monthlyTrend,
      summary: this.generateRatingSummary(averageRating, ratings.length),
    };
  }

  private calculateMonthlyTrend(ratings: any[]) {
    const monthlyData: { [key: string]: { total: number; count: number } } = {};

    ratings.forEach(rating => {
      const date = new Date(rating.createdAt);
      const monthKey = `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { total: 0, count: 0 };
      }
      
      monthlyData[monthKey].total += rating.rating;
      monthlyData[monthKey].count += 1;
    });

    return Object.entries(monthlyData)
      .map(([month, data]) => ({
        month,
        averageRating: Number((data.total / data.count).toFixed(2)),
        ratingCount: data.count,
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  private generateRatingSummary(averageRating: number, totalRatings: number): string {
    if (totalRatings === 0) return 'No ratings yet';
    
    if (averageRating >= 4.5) return 'Excellent ratings!';
    if (averageRating >= 4.0) return 'Very good ratings';
    if (averageRating >= 3.5) return 'Good ratings';
    if (averageRating >= 3.0) return 'Average ratings';
    return 'Needs improvement';
  }

  async updateUserRating(ratingId: string, userId: string, updateRatingDto: UpdateRatingDto) {
    // Verify the rating belongs to the user
    const rating = await this.prisma.rating.findUnique({
      where: { id: ratingId },
      include: { user: true },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    if (rating.userId !== userId) {
      throw new ForbiddenException('You can only update your own ratings');
    }

    return this.prisma.rating.update({
      where: { id: ratingId },
      data: {
        rating: updateRatingDto.rating,
        comment: updateRatingDto.comment,
        updatedAt: new Date(),
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }

  async removeUserRating(ratingId: string, userId: string) {
    // Verify the rating belongs to the user
    const rating = await this.prisma.rating.findUnique({
      where: { id: ratingId },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    if (rating.userId !== userId) {
      throw new ForbiddenException('You can only delete your own ratings');
    }

    return this.prisma.rating.delete({
      where: { id: ratingId },
    });
  }

  async remove(ratingId: string) {
    // Admin function - no user validation
    const rating = await this.prisma.rating.findUnique({
      where: { id: ratingId },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    return this.prisma.rating.delete({
      where: { id: ratingId },
    });
  }

  async findAll(options: { page: number; limit: number; filters: any }) {
    const where: any = {};

    if (options.filters.storeId) {
      where.storeId = options.filters.storeId;
    }

    if (options.filters.userId) {
      where.userId = options.filters.userId;
    }

    if (options.filters.minRating) {
      where.rating = { gte: parseInt(options.filters.minRating) };
    }

    const skip = (options.page - 1) * options.limit;

    const [ratings, total] = await Promise.all([
      this.prisma.rating.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
          store: {
            select: {
              id: true,
              name: true,
              address: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: options.limit,
      }),
      this.prisma.rating.count({ where }),
    ]);

    return {
      data: ratings,
      meta: {
        page: options.page,
        limit: options.limit,
        total,
        totalPages: Math.ceil(total / options.limit),
      },
    };
  }

  async findById(id: string) {
    const rating = await this.prisma.rating.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            address: true,
            role: true,
          },
        },
        store: {
          select: {
            id: true,
            name: true,
            address: true,
            email: true,
          },
        },
      },
    });

    if (!rating) {
      throw new NotFoundException('Rating not found');
    }

    return rating;
  }

  private calculateAverageRating(ratings: any[]): number {
    if (ratings.length === 0) return 0;
    const sum = ratings.reduce((acc, rating) => acc + rating.rating, 0);
    return Number((sum / ratings.length).toFixed(1));
  }

  // Advanced analytics for admin
  async getRatingAnalytics() {
    const totalRatings = await this.prisma.rating.count();
    const averageRating = await this.prisma.rating.aggregate({
      _avg: { rating: true },
    });

    const ratingDistribution = await this.prisma.rating.groupBy({
      by: ['rating'],
      _count: true,
    });

    const recentRatings = await this.prisma.rating.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { name: true, email: true },
        },
        store: {
          select: { name: true },
        },
      },
    });

    const monthlyGrowth = await this.calculateMonthlyGrowth();

    return {
      totalRatings,
      averageRating: Number(averageRating._avg.rating?.toFixed(2) || 0),
      ratingDistribution: ratingDistribution.reduce((acc, item) => {
        acc[item.rating] = item._count;
        return acc;
      }, {} as { [key: number]: number }),
      recentRatings,
      monthlyGrowth,
      summary: {
        totalUsersRated: await this.prisma.rating.groupBy({
          by: ['userId'],
          _count: true,
        }).then(groups => groups.length),
        totalStoresRated: await this.prisma.rating.groupBy({
          by: ['storeId'],
          _count: true,
        }).then(groups => groups.length),
      },
    };
  }

  private async calculateMonthlyGrowth() {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const monthlyData = await this.prisma.rating.groupBy({
      by: ['createdAt'],
      where: {
        createdAt: {
          gte: twelveMonthsAgo,
        },
      },
      _count: true,
    });

    // Group by month and calculate growth
    const monthlyGroups: { [key: string]: number } = {};
    
    monthlyData.forEach(item => {
      const month = item.createdAt.toISOString().substring(0, 7); // YYYY-MM
      monthlyGroups[month] = (monthlyGroups[month] || 0) + item._count;
    });

    return Object.entries(monthlyGroups)
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }
}