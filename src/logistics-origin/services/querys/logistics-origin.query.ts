import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class LogisticsOriginQuery {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Obtiene todos los orígenes de una empresa logística.
   */
  async findAllByDeliveryCompanyId(deliveryCompanyId: string) {
    return this.prisma.logisticsOrigin.findMany({
      where: {
        deliveryCompanyId,
      },
      select: {
        id: true,
        businessId: true,
        deliveryCompanyId: true,
        name: true,
        phone: true, 
        address: true,
        latitude: true,
        longitude: true,
        defaultNotes: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        logisticsNodeId: true,
        account: {
          select: {
            id: true,
            isActive: true,
            username: true
          }
        }
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  /**
   * Obtiene un origen por su ID,
   * verificando que pertenezca a la empresa logística.
   */
  async findById(id: string, deliveryCompanyId: string) {
    return this.prisma.logisticsOrigin.findFirst({
      where: {
        id,
        deliveryCompanyId,
      },
    });
  }

  async findOneByBusinessId(businessId: string, deliveryCompanyId: string) {
    console.log(businessId, deliveryCompanyId);
    return await this.prisma.logisticsOrigin.findUnique({
      where: {
        businessId_deliveryCompanyId: {
          businessId: businessId,
          deliveryCompanyId: deliveryCompanyId,
        },
      },
      select: {
        id: true,
      },
    });
  }
}
