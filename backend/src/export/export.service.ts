// backend/src/export/export.service.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExportService {
  constructor(private prisma: PrismaService) {}

  async exportUsers(res: Response, filters: any) {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Users');

    // Add headers
    worksheet.columns = [
      { header: 'Name', key: 'name', width: 30 },
      { header: 'Email', key: 'email', width: 30 },
      { header: 'Address', key: 'address', width: 40 },
      { header: 'Role', key: 'role', width: 15 },
      { header: 'Email Verified', key: 'emailVerified', width: 15 },
      { header: 'Created At', key: 'createdAt', width: 20 },
    ];

    // Apply filters
    const where = this.buildUserWhereClause(filters);

    const users = await this.prisma.user.findMany({ where });

    // Add data rows
    users.forEach(user => {
      worksheet.addRow({
        name: user.name,
        email: user.email,
        address: user.address,
        role: user.role,
        emailVerified: user.emailVerified ? 'Yes' : 'No',
        createdAt: user.createdAt.toISOString(),
      });
    });

    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=users.xlsx');

    await workbook.xlsx.write(res);
    res.end();
  }

  private buildUserWhereClause(filters: any) {
    const where: any = {};
    
    if (filters.name) {
      where.name = { contains: filters.name, mode: 'insensitive' };
    }
    if (filters.email) {
      where.email = { contains: filters.email, mode: 'insensitive' };
    }
    if (filters.role) {
      where.role = filters.role;
    }

    return where;
  }
}