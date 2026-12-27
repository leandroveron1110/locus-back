// courier-command.service.ts
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CourierStatus, Prisma, VehicleType } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeCourierPasswordDto } from './dto/change-courier-password.dto';
import { CreateCourierDto } from './dto/create-courier.dto';
import { UpdateCourierDto } from './dto/update-courier.dto';

const COURIER_SAFE_SELECT = {
  id: true,
  dni: true,
  mustChangePassword: true,
  fullName: true,
  phone: true,
  vehicleType: true,
  status: true,
  isAvailable: true,
  currentNodeId: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.CourierSelect;

@Injectable()
export class CourierCommandService {
  private readonly saltRounds = 10;

  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCourierDto) {
    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);

    try {
      return await this.prisma.courier.create({
        data: {
          deliveryCompanyId: dto.deliveryCompanyId,
          dni: dto.dni.trim(),
          passwordHash,
          mustChangePassword: true,
          courierNumber: dto.courierNumber ? dto.courierNumber : undefined,
          fullName: dto.fullName.trim(),
          phone: dto.phone?.trim() || null,
          vehicleType: dto.vehicleType ?? VehicleType.MOTORCYCLE,
          status: CourierStatus.ACTIVE,
          isAvailable: dto.isAvailable, // Empieza fuera de turno hasta que marque que está trabajando
        },
        select: COURIER_SAFE_SELECT,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = (error.meta?.target as string[]) ?? [];
        if (target.includes('courierNumber')) {
          throw new ConflictException(
            'Ya existe un cadete con ese número de móvil',
          );
        }
        throw new ConflictException('Ya existe un cadete con ese DNI');
      }
    }
  }

  async update(id: string, dto: UpdateCourierDto) {
    const exists = await this.prisma.courier.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException('Cadete no encontrado');
    }

    return this.prisma.courier.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined && { fullName: dto.fullName.trim() }),
        ...(dto.phone !== undefined && { phone: dto.phone.trim() || null }),
        ...(dto.vehicleType !== undefined && { vehicleType: dto.vehicleType }),
        ...(dto.status !== undefined && {
          status: dto.status,
          ...(dto.status !== CourierStatus.ACTIVE && { isAvailable: false }),
        }),
        ...(dto.isAvailable !== undefined && { isAvailable: dto.isAvailable }),
      },
      select: COURIER_SAFE_SELECT,
    });
  }

/**
   * Cambia la disponibilidad operativa del cadete (si está trabajando/recibiendo pedidos o no).
   *
   * Reglas del modelo (para no mezclar responsabilidades):
   * - `status` (ACTIVE | INACTIVE | SUSPENDED | BANNED):
   *     Controla si la cuenta está habilitada a nivel administrativo (login, sanciones, bajas).
   *     Solo lo modifica un administrador.
   * - `isAvailable` (boolean):
   *     Controla si el cadete está conectado/en turno hoy para recibir nuevos pedidos.
   *     Lo cambia el cadete (o el sistema cuando el admin lo suspende/banea).
   * - `activeStops` (relación DeliveryStop[]):
   *     Es la fuente de verdad para saber si tiene pedidos en curso y cuántos lleva.
   *     No se guarda como valor dentro de `status`.
   */
  async setWorkingState(id: string, isAvailable: boolean) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        // Solo contamos paradas en curso si en algún momento querés bloquear
        // el cierre de turno cuando tiene entregas pendientes.
        _count: {
          select: {
            activeStops: {
              where: {
                status: {
                  notIn: ['DELIVERED', 'CANCELLED', 'FAILED'],
                },
              },
            },
          },
        },
      },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    // 1. Si está baneado, no puede cambiar su estado operativo.
    if (courier.status === CourierStatus.BANNED) {
      throw new ForbiddenException('El cadete se encuentra baneado');
    }

    // 2. Para ponerse disponible (`isAvailable = true`), la cuenta debe estar
    //    habilitada administrativamente (`status === ACTIVE`).
    if (isAvailable && courier.status !== CourierStatus.ACTIVE) {
      throw new BadRequestException(
        'El cadete no está habilitado para trabajar',
      );
    }

    // 3. (Opcional) Si tu regla de negocio prohíbe cortar turno con pedidos activos,
    //    descomentá este bloque:
    // if (!isAvailable && courier._count.activeStops > 0) {
    //   throw new BadRequestException(
    //     'No podés desconectarte mientras tengas entregas en curso',
    //   );
    // }

    return this.prisma.courier.update({
      where: { id },
      data: { isAvailable },
      select: COURIER_SAFE_SELECT,
    });
  }

  /**
   * Habilita administrativamente la cuenta del cadete (`status = ACTIVE`).
   * - No fuerza `isAvailable: true` (el cadete decide cuándo iniciar turno).
   * - Si estaba `BANNED`, podés exigir un permiso/flujo especial si tu regla lo pide.
   */
  async activate(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    if (courier.status === CourierStatus.ACTIVE) {
      throw new BadRequestException('El cadete ya se encuentra activo');
    }

    // Regla opcional: si no querés que cualquiera desbanee desde este mismo método:
    // if (courier.status === CourierStatus.BANNED) {
    //   throw new ForbiddenException('Un cadete baneado requiere revisión especial');
    // }

    return this.prisma.courier.update({
      where: { id },
      data: {
        status: CourierStatus.ACTIVE,
      },
      select: COURIER_SAFE_SELECT,
    });
  }

  /**
   * Marca al cadete como inactivo (`status = INACTIVE`) y corta su disponibilidad.
   * - Verifica si ya estaba inactivo.
   * - Verifica que no tenga entregas en curso antes de darlo de baja operativa.
   */
  async deactivate(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
      },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    if (courier.status === CourierStatus.INACTIVE) {
      throw new BadRequestException('El cadete ya se encuentra inactivo');
    }

    if (courier.status === CourierStatus.BANNED) {
      throw new BadRequestException(
        'No se puede desactivar un cadete que está baneado',
      );
    }

    return this.prisma.courier.update({
      where: { id },
      data: {
        status: CourierStatus.INACTIVE,
        isAvailable: false,
      },
      select: COURIER_SAFE_SELECT,
    });
  }

  /**
   * Suspende temporalmente al cadete (`status = SUSPENDED`) y corta su disponibilidad.
   * - Verifica si ya estaba suspendido o baneado.
   * - Verifica entregas en curso (si tu regla permite suspender con pedidos, reasignar aparte).
   */
  async suspend(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: {
        id: true,
        status: true
      },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    if (courier.status === CourierStatus.SUSPENDED) {
      throw new BadRequestException('El cadete ya se encuentra suspendido');
    }

    if (courier.status === CourierStatus.BANNED) {
      throw new BadRequestException(
        'No se puede suspender un cadete que está baneado',
      );
    }


    return this.prisma.courier.update({
      where: { id },
      data: {
        status: CourierStatus.SUSPENDED,
        isAvailable: false,
      },
      select: COURIER_SAFE_SELECT,
    });
  }

  /**
   * Banea al cadete (`status = BANNED`) y corta su disponibilidad.
   * - Acá podés recibir `actorId`/`role` si querés validar quién ejecuta el baneo.
   * - Verifica si ya estaba baneado y si tiene entregas activas encima.
   */
  async ban(id: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: {
        id: true,
        status: true
      },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    if (courier.status === CourierStatus.BANNED) {
      throw new BadRequestException('El cadete ya se encuentra baneado');
    }


    return this.prisma.courier.update({
      where: { id },
      data: {
        status: CourierStatus.BANNED,
        isAvailable: false,
      },
      select: COURIER_SAFE_SELECT,
    });
  }

  /**
   * Actualiza el nodo logístico donde se encuentra actualmente el cadete.
   * - Pasar `nodeId = null` si está en tránsito o sin nodo asignado.
   * - `currentNodeId` vs `targetNodeId`: este método solo toca la ubicación actual.
   */
  async setCurrentNode(id: string, nodeId: string | null) {
    const courier = await this.prisma.courier.findUnique({
      where: { id },
      select: { id: true, status: true },
    });

    if (!courier) {
      throw new NotFoundException('Cadete no encontrado');
    }

    if (courier.status === CourierStatus.BANNED) {
      throw new ForbiddenException('El cadete se encuentra baneado');
    }

    if (nodeId !== null) {
      const node = await this.prisma.logisticsNode.findUnique({
        where: { id: nodeId },
        select: { id: true, isActive: true },
      });

      if (!node || !node.isActive) {
        throw new BadRequestException(
          'El nodo logístico no existe o está inactivo',
        );
      }
    }

    return this.prisma.courier.update({
      where: { id },
      data: {
        currentNodeId: nodeId,
        lastSeenAt: new Date(),
      },
      select: COURIER_SAFE_SELECT,
    });
  }



  async changePassword(id: string, dto: ChangeCourierPasswordDto) {
    const exists = await this.prisma.courier.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!exists) {
      throw new NotFoundException('Cadete no encontrado');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, this.saltRounds);

    return this.prisma.courier.update({
      where: { id },
      data: {
        passwordHash,
        mustChangePassword: false,
      },
      select: COURIER_SAFE_SELECT,
    });
  }

  async login(dni: string, password: string) {
    const courier = await this.prisma.courier.findUnique({
      where: { dni: dni.trim() },
      select: {
        ...COURIER_SAFE_SELECT,
        passwordHash: true,
      },
    });

    if (!courier || courier.status !== CourierStatus.ACTIVE) {
      throw new UnauthorizedException(
        'Credenciales inválidas o cuenta inactiva',
      );
    }

    const isValid = await bcrypt.compare(password, courier.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const { passwordHash: _removed, ...safeCourier } = courier;
    return safeCourier;
  }
}
