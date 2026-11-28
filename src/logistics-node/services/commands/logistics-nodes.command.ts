
import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateLogisticsNodeDto } from 'src/logistics-node/dto/create-logistics-node.dto';
import { UpdateLogisticsNodeDto } from 'src/logistics-node/dto/update-logistics-node.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LogisticsNodesCommand {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  // ==========================================================
  // CREATE
  // ==========================================================

  async create(dto: CreateLogisticsNodeDto) {
    this.validatePolygon(dto.polygon);

    try {
      return await this.prisma.logisticsNode.create({
        data: {
          name: dto.name.trim(),
          code: dto.code.trim().toUpperCase(),
          description: dto.description?.trim() || null,
          polygon: dto.polygon as Prisma.InputJsonValue,
          isActive: dto.isActive ?? true,
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  // ==========================================================
  // UPDATE
  // ==========================================================

  async update(id: string, dto: UpdateLogisticsNodeDto) {
    const existing = await this.prisma.logisticsNode.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Logistics node not found');
    }

    if (dto.polygon !== undefined) {
      this.validatePolygon(dto.polygon);
    }

    try {
      return await this.prisma.logisticsNode.update({
        where: { id },
        data: {
          ...(dto.name !== undefined && {
            name: dto.name.trim(),
          }),
          ...(dto.code !== undefined && {
            code: dto.code.trim().toUpperCase(),
          }),
          ...(dto.description !== undefined && {
            description: dto.description.trim() || null,
          }),
          ...(dto.polygon !== undefined && {
            polygon: dto.polygon as Prisma.InputJsonValue,
          }),
          ...(dto.isActive !== undefined && {
            isActive: dto.isActive,
          }),
        },
      });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  // ==========================================================
  // DELETE
  // ==========================================================

  async delete(id: string) {
    try {
      await this.prisma.logisticsNode.delete({
        where: { id },
      });

      return {
        success: true,
        id,
      };
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  // ==========================================================
  // GEOJSON VALIDATION
  // ==========================================================

  private validatePolygon(value: unknown): void {
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value)
    ) {
      throw new BadRequestException('Invalid GeoJSON polygon');
    }

    const polygon = value as Record<string, unknown>;

    if (polygon.type !== 'Polygon') {
      throw new BadRequestException('GeoJSON type must be Polygon');
    }

    if (
      !Array.isArray(polygon.coordinates) ||
      polygon.coordinates.length === 0
    ) {
      throw new BadRequestException('Polygon must contain coordinates');
    }

    for (const ring of polygon.coordinates) {
      if (!Array.isArray(ring) || ring.length < 4) {
        throw new BadRequestException('Invalid polygon ring');
      }

      for (const position of ring) {
        if (
          !Array.isArray(position) ||
          position.length < 2 ||
          !Number.isFinite(position[0]) ||
          !Number.isFinite(position[1]) ||
          position[0] < -180 ||
          position[0] > 180 ||
          position[1] < -90 ||
          position[1] > 90
        ) {
          throw new BadRequestException('Invalid polygon coordinates');
        }
      }

      const first = ring[0];
      const last = ring[ring.length - 1];

      if (
        first[0] !== last[0] ||
        first[1] !== last[1]
      ) {
        throw new BadRequestException('Polygon ring must be closed');
      }
    }
  }

  // ==========================================================
  // ERROR HANDLING
  // ==========================================================

  private handlePrismaError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        throw new ConflictException('Logistics node code already exists');
      }

      if (error.code === 'P2003') {
        throw new ConflictException('Logistics node is being used');
      }

      if (error.code === 'P2025') {
        throw new NotFoundException('Logistics node not found');
      }
    }

    throw error;
  }
}
