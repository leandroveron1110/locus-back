// src/auth/auth.module.ts
import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport'; // Módulo de Passport
import { JwtModule } from '@nestjs/jwt'; // Módulo para JWT
import { ConfigModule, ConfigService } from '@nestjs/config'; // Para variables de entorno
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module'; // Importa UsersModule para que AuthService y JwtStrategy lo usen
import { JwtStrategy } from './jwt.strategy';
// Importa tus Guards
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { AdminSecretGuard } from './guards/admin-secret.guard';
import { TOKENS } from 'src/common/constants/tokens';
import { DeliveryModule } from 'src/delivery/delivery.module';
import { EmployeesModule } from 'src/employees/employees.module';
import { BusinessModule } from 'src/business/business.module';
import { CourierModule } from 'src/courier/courier.module';
import { LogisticsOriginModule } from 'src/logistics-origin/logistic-origin.module';

@Module({
  imports: [
    // 1. Cargar variables de entorno:
    // Si ya tienes ConfigModule.forRoot({ isGlobal: true }) en tu AppModule,
    // NO lo repitas aquí. Simplemente importa ConfigModule.
    // Si no es global, lo pondrías aquí: ConfigModule.forRoot().
    ConfigModule,

    DeliveryModule,

    EmployeesModule,

    LogisticsOriginModule,

    BusinessModule,

    // 2. Importar UsersModule:
    // Permite que AuthService y JwtStrategy accedan a UsersService
    UsersModule,

    CourierModule,

    // 3. Configurar PassportModule:
    // Define la estrategia 'jwt' como la predeterminada para Passport
    PassportModule.register({ defaultStrategy: 'jwt' }),

    // 4. Configurar JwtModule para firmar y verificar tokens:
    // Usamos registerAsync para inyectar ConfigService y obtener JWT_SECRET.
    JwtModule.registerAsync({
      imports: [ConfigModule], // Necesario para inyectar ConfigService
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'), // Obtiene el secreto de las variables de entorno
        signOptions: { expiresIn: '15d' },
      }),
      inject: [ConfigService], // Especifica qué servicios inyectar en useFactory
    }),
  ],
  controllers: [AuthController], // Tus controladores de autenticación
  providers: [
    {
      provide: TOKENS.IAuthService,
      useClass: AuthService,
    },
    JwtStrategy, // Tu estrategia de JWT
    // Provee los Guards para que puedan ser usados con @UseGuards()
    JwtAuthGuard,
    AdminSecretGuard,
  ],
  exports: [
    TOKENS.IAuthService, // Exporta AuthService si otros módulos necesitan sus métodos (ej. para registrarse)
    // Exporta los Guards para que puedan ser utilizados en otros módulos (ej. UsersModule)
    JwtAuthGuard,
    AdminSecretGuard,
    // También puedes exportar JwtModule y PassportModule si otros módulos los necesitan directamente
    JwtModule,
    PassportModule,
  ],
})
export class AuthModule {}
