import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { CreateLogisticsOriginAccountDto } from 'src/logistics-origin/dto/create-logistics-origin-account.dto';
import { PrismaService } from 'src/prisma/prisma.service';

const ACCOUNT_SAFE_SELECT = {
  id: true,
  username: true,
  phone: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  logisticsOriginId: true,
  logisticsOrigin: {
    select: {
      id: true,
      name: true,
      address: true,
      latitude: true,
      longitude: true,
      businessId: true,
    },
  },
} satisfies Prisma.LogisticsOriginAccountSelect;

@Injectable()
export class LogisticsOriginAccountService {
  constructor(private readonly prisma: PrismaService) {}

  async createAccount(dto: CreateLogisticsOriginAccountDto) {
    const normalizedUsername = dto.username.trim().toLowerCase();
    const normalizedPhone = dto.phone?.trim() || null;

    const originExists = await this.prisma.logisticsOrigin.findUnique({
      where: { id: dto.logisticsOriginId },
      select: { id: true },
    });

    if (!originExists) {
      throw new NotFoundException('El punto de origen logístico no existe');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.logisticsOriginAccount.create({
        data: {
          logisticsOriginId: dto.logisticsOriginId,
          username: normalizedUsername,
          phone: normalizedPhone,
          passwordHash,
        },
        select: ACCOUNT_SAFE_SELECT,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = (error.meta?.target as string[]) ?? [];

        if (target.includes('logisticsOriginId')) {
          throw new ConflictException(
            'Este origen logístico ya tiene una cuenta asignada',
          );
        }
        if (target.includes('username')) {
          throw new ConflictException('El nombre de usuario ya está en uso');
        }
        if (target.includes('phone')) {
          throw new ConflictException('El teléfono ya está registrado');
        }

        throw new ConflictException('Ya existe una cuenta con esos datos');
      }

      throw error;
    }
  }

  async login(username: string, password: string) {
    const normalizedUsername = username.trim().toLowerCase();

    const account = await this.prisma.logisticsOriginAccount.findUnique({
      where: { username: normalizedUsername },
      select: {
        ...ACCOUNT_SAFE_SELECT,
        passwordHash: true,
      },
    });

    if (!account || !account.isActive) {
      throw new UnauthorizedException(
        'Credenciales inválidas o cuenta inactiva',
      );
    }

    const isValid = await bcrypt.compare(password, account.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const { passwordHash: _removed, ...safeAccount } = account;
    return safeAccount;
  }
}