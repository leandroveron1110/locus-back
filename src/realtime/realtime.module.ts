
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';

import { EventGateway } from './gatways/event.gateway';
import { BusinessGateway } from './gatways/business.gateway';
import { NodeGateway } from './gatways/node.gateway';

import { EventPublisherService } from './services/event-publisher.service';
import { RoomAuthorizationService } from './services/room-authorization.service';
import { SocketIoRealtimeTransport } from './services/socket-io-realtime-transport.service';

import { RealtimeTransport } from './ports/realtime-transport.port';
import { LogisticsOriginGateway } from './gatways/logistics-origin.gateway';

@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;

        if (!secret) {
          throw new Error('JWT_SECRET no está configurado');
        }

        return { secret };
      },
    }),
  ],

  providers: [
    EventGateway,
    BusinessGateway,
    NodeGateway,
    RoomAuthorizationService,
    SocketIoRealtimeTransport,
    {
      provide: RealtimeTransport,
      useExisting: SocketIoRealtimeTransport,
    },
    LogisticsOriginGateway,
    EventPublisherService,
  ],

  exports: [
    EventPublisherService,
    RealtimeTransport,
    NodeGateway,
    LogisticsOriginGateway
  ],
})
export class RealtimeModule {}
