import { INestApplication, Injectable, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  async onModuleInit() {
    await this.$connect();
  }

  async enableShutdownHooks(app: INestApplication) {
    process.on('beforeExit', async () => {
      await app.close();
    });
  }

  constructor() {
    super({
      log: ['query', 'info', 'warn', 'error'],
    });

    Object.assign(this, this.$extends({
      name: 'RatingsPlatformExtensions',
      model: {
        $allModels: {
          // Soft delete extension
          async softDelete<T extends object>(this: T, where: any) {
            const context = this;
            if ('deletedAt' in context) {
              return (context as any).update({
                where,
                data: { deletedAt: new Date() },
              });
            }
            return (context as any).delete({ where });
          },

          // Find active records (excluding soft deleted)
          async findActive<T extends object>(this: T, where: any = {}) {
            const context = this;
            if ('deletedAt' in context) {
              return (context as any).findMany({
                where: { ...where, deletedAt: null },
              });
            }
            return (context as any).findMany({ where });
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
            args.data.password = await this._hashPassword(args.data.password);
            return query(args);
          },

          async update({ args, query }) {
            args.data.password = await this._hashPassword(args.data.password);
            return query(args);
          },
        },
      },
    }));
  }

  private async _hashPassword(
    password: string | { set: string } | undefined | null,
  ): Promise<string | { set: string } | undefined | null> {
    if (password) {
      const bcrypt = await import('bcryptjs');
      let passwordToHash: string | undefined;

      if (typeof password === 'string') {
        passwordToHash = password;
      } else if (typeof password === 'object' && 'set' in password && typeof password.set === 'string') {
        passwordToHash = password.set;
      }

      if (typeof passwordToHash === 'string') {
        const hashedPassword = await bcrypt.hash(passwordToHash, 12);
        if (typeof password === 'object' && 'set' in password) {
          password.set = hashedPassword;
        } else {
          password = hashedPassword;
        }
      }
    }
    return password;
  }
}