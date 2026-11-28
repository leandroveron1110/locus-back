import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateLogisticsOriginDto, UpdateLogisticsOriginDto } from 'src/logistics-origin/dto/create-logistics-origin.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LogisticsOriginCommand {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Crea un nuevo origen logístico.
   */
async create(
  deliveryCompanyId: string,
  createDto: CreateLogisticsOriginDto,
) {
  return this.prisma.logisticsOrigin.create({
    data: {
      businessId: createDto.businessId ?? null,
      deliveryCompanyId,
      name: createDto.name,
      phone: createDto.phone ?? null,
      address: createDto.address,
      latitude: createDto.latitude,
      longitude: createDto.longitude,
      defaultNotes: createDto.defaultNotes ?? null,
      logisticsNodeId: createDto.nodeId ?? null,
    },
  });
}

async update(
  id: string,
  deliveryCompanyId: string,
  updateDto: UpdateLogisticsOriginDto,
) {
  const origin = await this.prisma.logisticsOrigin.findFirst({
    where: { id, deliveryCompanyId },
    select: { id: true },
  });

  if (!origin) {
    throw new NotFoundException('Origen logístico no encontrado');
  }

  return this.prisma.logisticsOrigin.update({
    where: { id: origin.id },
    data: {
      ...(updateDto.businessId !== undefined && { businessId: updateDto.businessId }),
      ...(updateDto.name !== undefined && { name: updateDto.name }),
      ...(updateDto.phone !== undefined && { phone: updateDto.phone }),
      ...(updateDto.address !== undefined && { address: updateDto.address }),
      ...(updateDto.latitude !== undefined && { latitude: updateDto.latitude }),
      ...(updateDto.longitude !== undefined && { longitude: updateDto.longitude }),
      ...(updateDto.defaultNotes !== undefined && { defaultNotes: updateDto.defaultNotes }),
      ...(updateDto.isActive !== undefined && { isActive: updateDto.isActive }),
      ...(updateDto.nodeId !== undefined && { logisticsNodeId: updateDto.nodeId }),
    },
  });
}



  /**
   * Elimina un origen logístico.
   */
  async delete(
    id: string,
    deliveryCompanyId: string,
  ) {
    const origin = await this.prisma.logisticsOrigin.findFirst({
      where: {
        id,
        deliveryCompanyId,
      },
      select: {
        id: true,
      },
    });

    if (!origin) {
      throw new NotFoundException('Origen logístico no encontrado');
    }

    return this.prisma.logisticsOrigin.delete({
      where: {
        id: origin.id,
      },
    });
  }
}