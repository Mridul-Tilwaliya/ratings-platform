// backend/src/prisma/database-health.indicator.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma.service';

export interface DatabaseHealth {
  status: 'up' | 'down';
  timestamp: string;
  responseTime: number;
  details?: any;
}

@Injectable()
export class DatabaseHealthIndicator {
  constructor(private prisma: PrismaService) {}

  async check(): Promise<DatabaseHealth> {
    const startTime = Date.now();
    
    try {
      // Basic connection check
      await this.prisma.$queryRaw`SELECT 1`;
      const responseTime = Date.now() - startTime;

      // Additional health metrics
      const metrics = await this.getDatabaseMetrics();

      return {
        status: 'up',
        timestamp: new Date().toISOString(),
        responseTime,
        details: metrics,
      };
    } catch (error) {
      return {
        status: 'down',
        timestamp: new Date().toISOString(),
        responseTime: Date.now() - startTime,
        details: { error: error.message },
      };
    }
  }

  private async getDatabaseMetrics() {
    try {
      const [
        userCount,
        storeCount,
        ratingCount,
        activeConnections,
      ] = await Promise.all([
        this.prisma.user.count(),
        this.prisma.store.count(),
        this.prisma.rating.count(),
        this.getActiveConnections(),
      ]);

      return {
        userCount,
        storeCount,
        ratingCount,
        activeConnections,
        databaseSize: await this.getDatabaseSize(),
      };
    } catch (error) {
      return { error: 'Failed to fetch metrics' };
    }
  }

  private async getActiveConnections(): Promise<number> {
    try {
      // PostgreSQL
      const result = await this.prisma.$queryRaw<{ count: string }[]>`
        SELECT count(*) FROM pg_stat_activity WHERE datname = current_database()
      `;
      return parseInt(result[0]?.count || '0');
    } catch {
      try {
        // MySQL
        const result = await this.prisma.$queryRaw<{ count: number }[]>`
          SELECT COUNT(*) as count FROM information_schema.processlist 
          WHERE db = DATABASE()
        `;
        return result[0]?.count || 0;
      } catch {
        return 0;
      }
    }
  }

  private async getDatabaseSize(): Promise<string> {
    try {
      // PostgreSQL
      const result = await this.prisma.$queryRaw<{ size: string }[]>`
        SELECT pg_size_pretty(pg_database_size(current_database())) as size
      `;
      return result[0]?.size || 'Unknown';
    } catch {
      try {
        // MySQL
        const result = await this.prisma.$queryRaw<{ size: number }[]>`
          SELECT ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) as size 
          FROM information_schema.tables 
          WHERE table_schema = DATABASE()
        `;
        return `${result[0]?.size} MB` || 'Unknown';
      } catch {
        return 'Unknown';
      }
    }
  }
}