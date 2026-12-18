// src/auth/auth.controller.ts
import {
  Controller,
  Post,
  Body,
  Get,
  Inject,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/response/login.dto';
import { User } from './decorators/user.decorator';
import { TOKENS } from 'src/common/constants/tokens';
import { CreateUserDto } from 'src/users/dto/Request/create-user.dto';
import { Public } from './decorators/public.decorator';
import { LoginLogisticsOriginDto } from './dto/login-logistics-origin.dto';

@Controller('auth') // Las rutas de este controlador comenzarán con /auth
export class AuthController {
  constructor(
    @Inject(TOKENS.IAuthService)
    private authService: AuthService,
  ) {}

  // -------------------------------
  // Registro (signup)
  // -------------------------------
  @Post('register')
  @Public() 
  async register(@Body() createUserDto: CreateUserDto) {
    // Si no se pasa role, se crea como CLIENT automáticamente
    if (!createUserDto.role || createUserDto.role === 'CLIENT') {
      return this.authService.create(createUserDto);
    }

    // OWNER necesita JWT_SECRET
    if (createUserDto.role === 'OWNER') {
      if (createUserDto.secretKey !== process.env.OWNER_SECRET_KEY) {
        throw new BadRequestException('Clave secreta inválida para crear OWNER');
      }
    }

    // ADMIN necesita ADMIN_SECRET_KEY
    if (createUserDto.role === 'ADMIN') {
      if (createUserDto.secretKey !== process.env.ADMIN_SECRET_KEY) {
        throw new BadRequestException(
          'Clave secreta inválida para crear ADMIN',
        );
      }
    }

    return this.authService.create(createUserDto);
  }

  // -------------------------------
  // Login cliente
  // -------------------------------
  @Post('login/client')
  @Public()
  async loginClient(@Body() loginDto: LoginDto) {
    return this.authService.loginClient(loginDto);
  }

  // -------------------------------
  // Login negocio (dueño o empleado)
  // -------------------------------
  @Post('login/business')
  @Public()
  async loginBusiness(@Body() loginDto: Omit<LoginDto, 'role'>) {
    return this.authService.loginBusiness(loginDto);
  }

  // -------------------------------
  // Login cadetería (dueño o empleado)
  // -------------------------------
  @Post('login/delivery')
  @Public()
  async loginDelivery(@Body() loginDto: Omit<LoginDto, 'role'>) {
    console.log("control login delivery", loginDto)
    return this.authService.loginDelivery(loginDto);
  }

  @Post('login/delivery/courier')
  @Public()
  async loginDeliveryCourier(@Body() loginDto: {
    dni: string;
    password: string;
  }) {
    console.log("login co", loginDto)
    return this.authService.loginDeliveryCourier(loginDto);
  }

  // -------------------------------
  // Login punto de despacho (Hunay Go)
  // -------------------------------
  @Post('login/logistics-origin')
  @Public()
  async loginLogisticsOrigin(@Body() loginDto: LoginLogisticsOriginDto) {
    return this.authService.loginLogisticsOrigin(loginDto);
  }

  @Post('login/admin')
  @Public()
  async loginAdmin(@Body() loginDto: LoginDto) {
    return await this.authService.loginAdmin(loginDto);
  }

  @Get('me')
  async getMe(@User() user: any): Promise<LoginResponseDto> {
    return this.authService.getMe(user.id);
  }
}
