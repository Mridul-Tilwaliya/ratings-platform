// backend/src/prisma/prisma-client.extensions.ts
import { Prisma } from '@prisma/client';

export const userExtensions = {
  model: {
    user: {
      async findByEmail(email: string) {
        return Prisma.getExtensionContext(this).findUnique({
          where: { email },
        });
      },

      async findByIdWithStores(id: string) {
        return Prisma.getExtensionContext(this).findUnique({
          where: { id },
          include: {
            ownedStores: {
              include: {
                store: {
                  include: {
                    ratings: true,
                  },
                },
              },
            },
          },
        });
      },
    },
  },
};

export const storeExtensions = {
  model: {
    store: {
      async findByIdWithDetails(id: string) {
        return Prisma.getExtensionContext(this).findUnique({
          where: { id },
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
          },
        });
      },

      async calculateAverageRating(storeId: string) {
        const result = await Prisma.getExtensionContext(this).aggregate({
          where: { id: storeId },
          _avg: {
            ratings: {
              rating: true,
            },
          },
          _count: {
            ratings: true,
          },
        });

        return {
          averageRating: result._avg.ratings?.rating || 0,
          totalRatings: result._count.ratings,
        };
      },
    },
  },
};