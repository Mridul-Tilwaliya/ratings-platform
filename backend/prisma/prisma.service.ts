// backend/src/prisma/prisma.service.ts
import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(private configService: ConfigService) {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'error' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
      ],
      errorFormat: 'colorless',
      datasourceUrl: configService.get('DATABASE_URL'),
    });

    // Log database events in development
    if (this.configService.get('NODE_ENV') === 'development') {
      this.setupLogging();
    }
  }

  private async hashPassword(password: any): Promise<string> {
    const bcrypt = await import('bcryptjs');

    if (typeof password === 'object' && password !== null && 'set' in password && typeof password.set === 'string') {
      return bcrypt.hash(password.set, 12);
    } else if (typeof password === 'string') {
      return bcrypt.hash(password, 12);
    }
    // This case should ideally not be reached if the calling code ensures valid input
    throw new Error('Invalid password format provided for hashing.');
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connection established');

    // Apply database extensions
    this.applyExtensions();
  }

  async onModuleDestroy() {
    await this.$disconnect();
    this.logger.log('Database connection closed');
  }

  private setupLogging() {
    this.$on('query' as any, (event: any) => {
      this.logger.debug(`Query: ${event.query} | Params: ${event.params} | Duration: ${event.duration}ms`);
    });

    this.$on('error' as any, (event: any) => {
      this.logger.error(`Database Error: ${event.message}`);
    });

    this.$on('info' as any, (event: any) => {
      this.logger.log(`Database Info: ${event.message}`);
    });

    this.$on('warn' as any, (event: any) => {
      this.logger.warn(`Database Warning: ${event.message}`);
    });
  }

  private applyExtensions() {
    // Apply custom extensions to Prisma client
    const extendedClient = this.$extends({
      name: 'RatingsPlatformExtensions',
      model: {
        $allModels: {
          // Soft delete extension
          async softDelete<T extends { update: Function; delete: Function }>(this: T, where: any) {
            const context = this;
            if ('deletedAt' in context) {
              return context.update({
                where,
                data: { deletedAt: new Date() },
              });
            }
            return context.delete({ where });
          },

          // Find active records (excluding soft deleted)
          async findActive<T extends { findMany: Function }>(this: T, where: any = {}) {
            const context = this;
            if ('deletedAt' in context) {
              return context.findMany({
                where: { ...where, deletedAt: null },
              });
            }
            return context.findMany({ where });
          },
        },

        user: {
          async findByEmailWithStores(email: string) {
            return this.findUnique({
              where: { email },
              include: {
                ownedStores: {
                  include: {
                    store: {
                      include: {
                        ratings: {
                          include: {
                            user: {
                              select: {
                                name: true,
                                email: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                ratings: {
                  include: {
                    store: true,
                  },
                },
              },
            });
          },

          async getDashboardStats(userId: string) {
            const user = await this.findUnique({
              where: { id: userId },
              include: {
                ownedStores: {
                  include: {
                    store: {
                      include: {
                        ratings: true,
                        _count: {
                          select: { ratings: true },
                        },
                      },
                    },
                  },
                },
                ratings: {
                  include: {
                    store: true,
                  },
                },
              },
            });

            if (!user) return null;

            const stats = {
              totalStores: user.ownedStores.length,
              totalRatings: user.ratings.length,
              averageRating: 0,
              stores: user.ownedStores.map(ownership => {
                const store = ownership.store;
                const avgRating = store.ratings.length > 0 
                  ? store.ratings.reduce((sum, r) => sum + r.rating, 0) / store.ratings.length 
                  : 0;
                
                return {
                  ...store,
                  averageRating: Number(avgRating.toFixed(1)),
                  totalRatings: store._count.ratings,
                };
              }),
            };

            return stats;
          },
        },

        store: {
          async findWithStats(storeId: string) {
            const store = await this.findUnique({
              where: { id: storeId },
              include: {
                ratings: {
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
                _count: {
                  select: {
                    ratings: true,
                    owners: true,
                  },
                },
              },
            });

            if (!store) return null;

            const averageRating = store.ratings.length > 0
              ? store.ratings.reduce((sum, r) => sum + r.rating, 0) / store.ratings.length
              : 0;

            return {
              ...store,
              averageRating: Number(averageRating.toFixed(1)),
              ratingDistribution: this.calculateRatingDistribution(store.ratings),
            };
          },

          async searchStores(query: string, limit: number = 10) {
            return this.findMany({
              where: {
                OR: [
                  { name: { contains: query, mode: 'insensitive' } },
                  { address: { contains: query, mode: 'insensitive' } },
                  { email: { contains: query, mode: 'insensitive' } },
                ],
              },
              include: {
                ratings: true,
                _count: {
                  select: { ratings: true },
                },
              },
              take: limit,
              orderBy: {
                ratings: {
                  _count: 'desc',
                },
              },
            });
          },

          calculateRatingDistribution(ratings: any[]) {
            const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            ratings.forEach(rating => {
              if (rating.rating >= 1 && rating.rating <= 5) {
                distribution[rating.rating as keyof typeof distribution]++;
              }
            });
            return distribution;
          },
        },

        rating: {
          async getStoreAnalytics(storeId: string) {
            const ratings = await this.findMany({
              where: { storeId },
              select: {
                rating: true,
                createdAt: true,
                comment: true,
              },
              orderBy: { createdAt: 'desc' },
            });

            if (ratings.length === 0) {
              return {
                totalRatings: 0,
                averageRating: 0,
                ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
                recentComments: [],
              };
            }

            const averageRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
            const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            const recentComments = ratings.filter(r => r.comment).slice(0, 5);

            ratings.forEach(rating => {
              if (rating.rating >= 1 && rating.rating <= 5) {
                distribution[rating.rating as keyof typeof distribution]++;
              }
            });

            return {
              totalRatings: ratings.length,
              averageRating: Number(averageRating.toFixed(2)),
              ratingDistribution: distribution,
              recentComments,
            };
          },

          async getUserRatingHistory(userId: string, limit: number = 20) {
            return this.findMany({
              where: { userId },
              include: {
                store: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                  },
                },
              },
              orderBy: { createdAt: 'desc' },
              take: limit,
            });
          },
        },
      },

      // Query extensions
      query: {
        user: {
          async create({ args, query }) {
            // Hash password before creating user
            if (args.data.password !== undefined && args.data.password !== null) {
              args.data.password = await this.hashPassword(args.data.password);
            }
            return query(args);
          },

          async update({ args, query }) {
            // Hash password if it's being updated
            if (args.data.password !== undefined && args.data.password !== null) {
              args.data.password = await this.hashPassword(args.data.password);
            }
            return query(args);
          },
        },
      },
    });

    // Merge extensions with current client
    Object.assign(this, extendedClient);
  }

  // Database health check
  async healthCheck() {
    try {
      await this.$queryRaw`SELECT 1`;
      return { status: 'ok', timestamp: new Date().toISOString() };
    } catch (error) {
      this.logger.error('Database health check failed', error);
      return { status: 'error', error: error.message, timestamp: new Date().toISOString() };
    }
  }

  // Transaction helper
  async transaction<T>(callback: (prisma: PrismaService) => Promise<T>): Promise<T> {
    return this.$transaction(async (tx) => {
      return callback(tx as PrismaService);
    });
  }

  // Bulk operations
  async bulkUpsertRatings(ratings: Array<{
    userId: string;
    storeId: string;
    rating: number;
    comment?: string;
  }>) {
    const operations = ratings.map(rating =>
      this.rating.upsert({
        where: {
          userId_storeId: {
            userId: rating.userId,
            storeId: rating.storeId,
          },
        },
        update: {
          rating: rating.rating,
          comment: rating.comment,
          updatedAt: new Date(),
        },
        create: rating,
      })
    );

    return this.$transaction(operations);
  }

  // Database cleanup (for testing)
  async cleanDatabase() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Cannot clean database in production');
    }

    const models = Object.keys(this).filter(key => 
      !key.startsWith('_') && !key.startsWith('$') && key !== 'name'
    );

    const tables = models.map(model => 
      model.toLowerCase().replace('_', '')
    );

    // Disable foreign key checks
    await this.$executeRaw`SET FOREIGN_KEY_CHECKS = 0`;

    for (const table of tables) {
      try {
        await this.$executeRawUnsafe(`TRUNCATE TABLE ${table}`);
        this.logger.log(`Cleaned table: ${table}`);
      } catch (error) {
        this.logger.warn(`Could not clean table ${table}: ${error.message}`);
      }
    }

    // Re-enable foreign key checks
    await this.$executeRaw`SET FOREIGN_KEY_CHECKS = 1`;

    this.logger.log('Database cleanup completed');
  }

  // Database statistics
  async getDatabaseStats() {
    const [
      userCount,
      storeCount,
      ratingCount,
      recentUsers,
      topStores,
    ] = await Promise.all([
      this.user.count(),
      this.store.count(),
      this.rating.count(),
      this.user.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: { name: true, email: true, role: true, createdAt: true },
      }),
      this.store.findMany({
        take: 5,
        include: {
          ratings: true,
          _count: {
            select: { ratings: true },
          },
        },
      }),
    ]);

    const storesWithStats = topStores.map(store => ({
      ...store,
      averageRating: store.ratings.length > 0
        ? store.ratings.reduce((sum, r) => sum + r.rating, 0) / store.ratings.length
        : 0,
    })).sort((a, b) => b.averageRating - a.averageRating);

    return {
      userCount,
      storeCount,
      ratingCount,
      recentUsers,
      topStores: storesWithStats,
      databaseSize: await this.getDatabaseSize(),
    };
  }

  private async getDatabaseSize() {
    try {
      const result = await this.$queryRaw<{ size: string }[]>`
        SELECT pg_size_pretty(pg_database_size(current_database())) as size
      `;
      return result[0]?.size || 'Unknown';
    } catch (error) {
      // MySQL version
      const mysqlResult = await this.$queryRaw<{ size: number }[]>`
        SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) as size 
        FROM information_schema.tables 
        WHERE table_schema = DATABASE()
      `;
      return `${mysqlResult[0]?.size} MB` || 'Unknown';
    }
  }
}