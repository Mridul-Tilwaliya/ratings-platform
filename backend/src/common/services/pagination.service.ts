// backend/src/common/services/pagination.service.ts
import { Injectable } from '@nestjs/common';

export interface PaginationOptions {
  page: number;
  limit: number;
  sort?: string;
}

export interface PaginationResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

@Injectable()
export class PaginationService {
  async paginate<T>(
    model: any,
    where: any = {},
    options: PaginationOptions,
    include: any = {}
  ): Promise<PaginationResult<T>> {
    const page = Math.max(1, options.page);
    const limit = Math.min(50, Math.max(1, options.limit)); // Cap at 50 per page
    const skip = (page - 1) * limit;

    const orderBy = this.buildOrderBy(options.sort);

    const [data, total] = await Promise.all([
      model.findMany({
        where,
        include,
        skip,
        take: limit,
        orderBy,
      }),
      model.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  private buildOrderBy(sort: string): any {
    if (!sort) return { createdAt: 'desc' };

    const [field, direction] = sort.split(':');
    const validDirections = ['asc', 'desc'];
    const validDirection = validDirections.includes(direction) ? direction : 'asc';

    // Validate field to prevent SQL injection
    const validFields = ['name', 'email', 'createdAt', 'updatedAt', 'rating'];
    if (!validFields.includes(field)) {
      return { createdAt: 'desc' };
    }

    return { [field]: validDirection };
  }

  buildWhereClause(filters: any): any {
    const where: any = {};

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { email: { contains: filters.search, mode: 'insensitive' } },
        { address: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }

    if (filters.email) {
      where.email = { contains: filters.email, mode: 'insensitive' };
    }

    if (filters.role) {
      where.role = filters.role;
    }

    if (filters.minRating) {
      where.ratings = {
        some: {
          rating: { gte: parseInt(filters.minRating) },
        },
      };
    }

    if (filters.storeId) {
      where.storeId = filters.storeId;
    }

    if (filters.userId) {
      where.userId = filters.userId;
    }

    return where;
  }
}