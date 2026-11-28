import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LogisticsNodesQuery {
  constructor(private readonly prisma: PrismaService) {}

  // ==========================================================
  // MANIFEST (para sync offline del cliente)
  // ==========================================================

  async manifest(activeOnly = true) {
    const where = activeOnly ? { isActive: true } : undefined;

    const [count, last] = await Promise.all([
      this.prisma.logisticsNode.count({ where }),
      this.prisma.logisticsNode.findFirst({
        where,
        orderBy: { updatedAt: 'desc' },
        select: { updatedAt: true },
      }),
    ]);

    return {
      version: last ? `${count}-${last.updatedAt.getTime()}` : '0-0',
      count,
      activeOnly,
    };
  }

  // ==========================================================
  // SYNC PAYLOAD (solo lo que el cliente necesita)
  // ==========================================================

  async syncPayload(activeOnly = true) {
    const where = activeOnly ? { isActive: true } : undefined;

    return this.prisma.logisticsNode.findMany({
      where,
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        code: true,
        description: true,
        polygon: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  // ==========================================================
  // GET ALL
  // ==========================================================

  async findAll(activeOnly = false) {
    return this.prisma.logisticsNode.findMany({
      where: activeOnly ? { isActive: true } : undefined,

      orderBy: {
        name: 'asc',
      },
    });
  }

  async findAllCompanyId(companyId: string, activeOnly = false) {
    return this.prisma.logisticsNode.findMany({
      where: {},

      orderBy: {
        name: 'asc',
      },
    });
  }

  // ==========================================================
  // GET BY ID
  // ==========================================================

  async findById(id: string) {
    const node = await this.prisma.logisticsNode.findUnique({
      where: { id },
    });

    if (!node) {
      throw new NotFoundException('Logistics node not found');
    }

    return node;
  }
}
