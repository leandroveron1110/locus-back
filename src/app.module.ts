// src/app.module.ts
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CategoriesModule } from './categories/categories.module';
import { TargsModule } from './targs/targs.module';
import { BusinessModule } from './business/business.module';
import { ImageModule } from './image/image.module';
import { StatusModule } from './status/status.module';
import { WeeklyScheduleModule } from './weekly-schedule/weekly-schedule.module';
import { OfferedServiceModule } from './offered-service/offered-service.module';
import { RatingModule } from './rating/rating.module';
import { SearchModule } from './search/search.module';
import { UploadsModule } from './uploads/uploads.module';
import { IsBusinessIdExistsConstraint } from './common/validators/is-business-id-exists.validator';
import { FollowModule } from './follow/follow.module';
import { MenuModule } from './menu/menu.module';
import { MenuProductModule } from './menu-product/menu-product.module';
import { OrderModule } from './order/order.module';
import { AddressModule } from './address/address.module';
import { SocketModule } from './socket/socket.module';
import { DeliveryModule } from './delivery/delivery.module';
import { BusinessPaymentMethodsModule } from './business-payment-methods/business-payment-methods.module';
import { DeliveryZonesModule } from './delivery-zones/delivery-zones.module';
import { EmployeesModule } from './employees/employees.module';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RBACGuard } from './auth/guards/rbac.guard'; // Importa el nuevo RBACGuard
import { LoggingModule } from './logging/logging.module';
import { UploadsImageGlobalModule } from './uploads-image-global/uploads-image-global.module';
import { PushModule } from './push/push.module';
import { NotificationModule } from './notification/notification.module';
import { CacheModule } from '@nestjs/cache-manager';
import { HealthModule } from './health/health.module';
import { DeliveryCommandModule } from './delivery-command/delivery-command.module';
import { CashRegisterModule } from './cash-register/cash-register.module';
import { TreasuryAccountModule } from './TreasuryAccount/treasury-account.module';
import { RealtimeModule } from './realtime/realtime.module';
import { CourierModule } from './courier/courier.module';
import { LogisticsOriginModule } from './logistics-origin/logistic-origin.module';
import { LogisticsNodesModule } from './logistics-node/logistics-nodes.module';


@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    CacheModule.register({
      isGlobal: true, // Para no tener que importarlo en cada módulo
      ttl: 0,         // 0 significa que no expira por defecto (ideal para tus zonas)
      max: 10000,     // Cantidad máxima de elementos en memoria
    }),
    RealtimeModule,
    LogisticsOriginModule,
    LogisticsNodesModule,
    CourierModule,
    HealthModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    TreasuryAccountModule,
    CategoriesModule,
    TargsModule,
    BusinessModule,
    ImageModule,
    StatusModule,
    WeeklyScheduleModule,
    OfferedServiceModule,
    RatingModule,
    SearchModule,
    UploadsModule,
    FollowModule,
    MenuModule,
    MenuProductModule,
    OrderModule,
    AddressModule,
    SocketModule,
    DeliveryModule,
    BusinessPaymentMethodsModule,
    DeliveryZonesModule,
    EmployeesModule,
    LoggingModule,
    UploadsImageGlobalModule,
    PushModule,
    NotificationModule,
    DeliveryCommandModule,
    CashRegisterModule
  ],
  controllers: [AppController],
  providers: [
    AppService,
    IsBusinessIdExistsConstraint,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RBACGuard,
    },
  ],
})
export class AppModule {}