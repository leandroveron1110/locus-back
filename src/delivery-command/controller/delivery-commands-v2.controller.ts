// delivery-commands-v2.controller.ts
import {
  Controller,
  Post,
  Body,
  Patch,
  Get,
  Query,
  Delete,
  BadRequestException,
  Param,
} from '@nestjs/common';

import { CreateDeliveryCommandDtoV2 } from '../dtos/request/create-delivery-command-v2.dto';
import { Public } from 'src/auth/decorators/public.decorator';
// import { DeliveryCommandsV2Service } from '../services/command/delivery-command-v2.service';
// import { DeliveryQueriesV2Service } from '../services/query/delivery-queries-v2.service';
import { GetBusinessUpdatesQueryDto } from '../dtos/request/get-business-updates-query.dto';
import { DeliveryCommandWorkflow } from 'src/orchestrators/delivery-command/workflows/delivery-command.workflow';
import { CommandSource } from 'src/cores/delivery-command-core/public';
import { PrismaService } from 'src/prisma/prisma.service';
import { AssignDeliveryStopOrchestrator } from 'src/orchestrators/delivery-assignment/assign-delivery-stop.orchestrator';
import { AssignDeliveryStopInput } from 'src/cores/delivery-assignment-core/public';
import {
  DeliverDeliveryStopInput,
  UpdateDeliveryStopStatusInput,
} from 'src/cores/delivery-stop-core/public';
import { ListActiveCommandsDto } from '../services/query/list-active-commands/list-active-commands.dto';
import { ListActiveCommandsQuery } from '../services/query/list-active-commands/list-active-commands.query';
import { CreateDeliveryBusinessCommandDtoV2 } from '../dtos/request/create-delivery-business-command-v2.dto';
import { AssignDeliveryStopDto } from '../dtos/request/assing-delivery-stop.dto';

@Controller('delivery-commands-v2')
export class DeliveryCommandsV2Controller {
  constructor(
    private readonly prisma: PrismaService,
    // private readonly commandsService: DeliveryCommandsV2Service,
    // private readonly queriesService: DeliveryQueriesV2Service,
    private readonly deliveryCommandWorkflow: DeliveryCommandWorkflow,
    private readonly assignDeliveryStopOrchestrator: AssignDeliveryStopOrchestrator,
    private readonly listActiveCommandsQuery: ListActiveCommandsQuery,
  ) {}

  // ==========================================================================
  // ESCRITURAS (COMMANDS)
  // ==========================================================================

  @Post()
  @Public()
  create(@Body() dto: CreateDeliveryCommandDtoV2) {
    let { stops, ...comand } = dto;

    comand = {
      ...comand,
      source: CommandSource.LOGISTICS_PANEL,
    };
    return this.deliveryCommandWorkflow.createByLogistic({
      stops: stops,
      command: comand,
    });
  }

  @Post('business')
  @Public()
  createBussiness(@Body() dto: CreateDeliveryBusinessCommandDtoV2) {
    let { stops, ...comand } = dto;

    const comandCreate = {
      ...comand,
      source: CommandSource.BUSINESS_APP,
    };
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;
    if (deliveryCompanyId) {
      comand.deliveryCompanyId = deliveryCompanyId;
      return this.deliveryCommandWorkflow.createByBusiness({
        stops: stops,
        command: comandCreate,
      });
    }

    throw new Error(`Sin compania de delivery`);
  }

  @Post('assig')
  @Public()
  async assing(@Body() dto: AssignDeliveryStopDto) {
    return await this.assignDeliveryStopOrchestrator.assing(dto);
  }

  @Post('reassig')
  @Public()
  async reassing(@Body() dto: AssignDeliveryStopDto) {
    return await this.assignDeliveryStopOrchestrator.reassing(dto);
  }

  @Post('accepted')
  @Public()
  async updateStopStatus(@Body() input: { idCommand: string; nodeId: string }) {
    return await this.deliveryCommandWorkflow.accept({
      command: input.idCommand,
      nodeId: input.nodeId,
    });
  }

  @Patch('cancel/business/:orderId')
  @Public()
  baseCancelDispatch(@Param('orderId') orderId: string) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

    if (deliveryCompanyId) {
      return this.deliveryCommandWorkflow.cancelForBusiness(orderId);
    }
  }

  @Delete()
  @Public()
  async deleteAll() {
    const { count: co } = await this.prisma.deliveryCommandV2.deleteMany();
    const { count: c } = await this.prisma.deliveryStop.deleteMany();
    // const { count: deletCourier } = await this.prisma.courier.deleteMany();
    const { count: deletAssig } = await this.prisma.stopAssignment.deleteMany();
    // const { count: deletLogistic } =
    //   await this.prisma.logisticsOrigin.deleteMany();

    return {
      deliveryCommandV2: co,
      deliveryStop: c,
      // // courier: deletCourier,
      deletAssig: deletAssig,
      // logisticsOrigin: deletLogistic,
    };
  }

  // Caja: Obtener las cotizaciones o precios actualizados del día
  @Get()
  @Public()
  async getBusinessQuotesResolved() {
    return await this.prisma.$transaction(async (tx) => {
      const commands = await tx.deliveryCommandV2.findMany();
      const deliveryStops = await tx.deliveryStop.findMany();
      const assing = await tx.stopAssignment.findMany();

      return {
        commands,
        deliveryStops,
        assing,
      };
    });
  }

  // asingamos un cadete a un pedido
  // @Patch('base/in-transit')
  // @Public()
  // baseSetInTransit(@Body() dto: AssignDeliveryStopInput) {
  //   return this.assignDeliveryStopOrchestrator.execute(dto);
  // }

  @Get('base/active')
  @Public()
  async listActiveCommands(@Query() query: ListActiveCommandsDto) {
    return this.listActiveCommandsQuery.execute(query);
  }

  @Get('business/:businessId/dispatches')
  @Public()
  getBusinessDispatchesAccepted(@Param('businessId') businessId: string) {
    return this.listActiveCommandsQuery.getCommandListByBusinessId(businessId);
  }

  // @Patch(':id/base/assigned')
  // @Public()
  // baseSetAssigned(
  //   @Param('id') id: string,
  //   @Body('count') count?: number, // Recibe la cantidad opcional desde el body (ej: { count: 2 })
  // ) {
  //   // Si no mandan count, por defecto asigna 1
  //   const couriersToAdd = count && count > 0 ? count : 1;
  //   return this.commandsService.baseAssignCouriers(id, couriersToAdd);
  // }

  // // ==========================================================================
  // // ACCIONES DE BASE (OPERADOR LOGÍSTICO)
  // // ==========================================================================

  // @Patch(':id/base/quote')
  // @Public()
  // baseQuoteOrder(
  //   @Param('id') id: string,
  //   @Body('quotedCost') quotedCost: number,
  // ) {
  //   return this.commandsService.baseQuoteOrder(id, quotedCost);
  // }

  // @Patch(':id/base/accept')
  // @Public()
  // baseAcceptDispatch(@Param('id') id: string) {
  //   return this.commandsService.baseAcceptDispatch(id);
  // }

  // @Patch(':id/base/in-transit')
  // @Public()
  // baseSetInTransit(@Param('id') id: string) {
  //   return this.commandsService.baseSetInTransit(id);
  // }

  // // @Patch(':id/base/assigned')
  // // @Public()
  // // baseSetAssigned(
  // //   @Param('id') id: string,
  // //   @Body('count') count?: number, // Recibe la cantidad opcional desde el body (ej: { count: 2 })
  // // ) {
  // //   // Si no mandan count, por defecto asigna 1
  // //   const couriersToAdd = count && count > 0 ? count : 1;
  // //   return this.commandsService.baseAssignCouriers(id, couriersToAdd);
  // // }

  // @Patch(':id/base/in-completed')
  // @Public()
  // baseSetComplet(@Param('id') id: string) {
  //   return this.commandsService.baseSetComplet(id);
  // }

  // @Patch(':id')
  // @Public()
  // update(
  //   @Param('id') id: string,
  //   @Body()
  //   body: {
  //     businessStatus?: BusinessCommandStatusV2;
  //     logisticsStatus?: LogisticsCommandStatusV2;
  //     quotedCost?: number;
  //     externalId?: string;
  //     failureReason?: string;
  //     requiredCouriers?: number;
  //     isShareable?: boolean;
  //   },
  // ) {
  //   return this.commandsService.update(id, body);
  // }

  // @Patch('coords/:id')
  // @Public()
  // baseSaveDestinationCoords(
  //   @Param('id') id: string,
  //   @Body()
  //   body: {
  //     destinationAddress: string;
  //     destinationLatitude: number;
  //     destinationLongitude: number;
  //   },
  // ) {
  //   return this.commandsService.baseSaveDestinationCoords(id, body);
  // }

  // @Patch('business/:businessId/order/:orderId')
  // @Public()
  // updateFinished(
  //   @Param('businessId') businessId: string,
  //   @Param('orderId') orderId: string,
  // ) {
  //   return this.commandsService.updateFinished(businessId, orderId);
  // }

  // @Patch('business/:businessId/manual/:id')
  // @Public()
  // updateFinishedManual(
  //   @Param('businessId') businessId: string,
  //   @Param('id') id: string,
  // ) {
  //   return this.commandsService.updateFinishedManual(businessId, id);
  // }

  // @Patch('cancel/business/:businessId/order/:orderId')
  // @Public()
  // cancelByBusiness(
  //   @Param('businessId') businessId: string,
  //   @Param('orderId') orderId: string,
  // ) {
  //   return this.commandsService.cancelByBusiness(businessId, orderId);
  // }

  // // ==========================================================================
  // // LECTURAS DE NEGOCIO (QUERIES)
  // // ==========================================================================

  // // Caja: Obtener las cotizaciones o precios actualizados del día
  // @Get('business/:businessId/quotes')
  // @Public()
  // getBusinessQuotesResolved(@Param('businessId') businessId: string) {
  //   return this.queriesService.getBusinessQuotesResolved(businessId);
  // }

  // // Caja: Obtener los despachos completados hoy para el negocio
  // @Get('business/:businessId/dispatches')
  // @Public()
  // getBusinessDispatchesAccepted(@Param('businessId') businessId: string) {
  //   return this.queriesService.getBusinessDispatchesAccepted(businessId);
  // }

  // @Get('business/updates')
  // @Public()
  // async getBusinessUpdates(@Query() query: GetBusinessUpdatesQueryDto) {
  //   const lastSyncAt = query.lastSyncAt
  //     ? new Date(query.lastSyncAt)
  //     : undefined;

  //   if (lastSyncAt && Number.isNaN(lastSyncAt.getTime())) {
  //     throw new BadRequestException('lastSyncAt no es una fecha válida');
  //   }

  //   return this.queriesService.getBusinessUpdates(query.businessId, lastSyncAt);
  // }

  // // ==========================================================================
  // // LECTURAS DE BASE (OPERADOR LOGÍSTICO)
  // // ==========================================================================

  // // Base: Cotizaciones urgentes que esperan precio del operador
  // @Get('panel/base/urgent-quotes')
  // @Public()
  // getBaseUrgentQuotes(
  //   @Query() query: { zoneId?: string; limit?: string; page?: string },
  // ) {
  //   return this.queriesService.getBaseUrgentQuotes({
  //     zoneId: query.zoneId,
  //     limit: query.limit ? parseInt(query.limit, 10) : undefined,
  //     page: query.page ? parseInt(query.page, 10) : undefined,
  //   });
  // }

  // // Base: Despachos pendientes listos para mandar cadete
  // @Get('panel/base/pending-dispatches')
  // @Public()
  // getBasePendingDispatches(
  //   @Query() query: { zoneId?: string; limit?: string; page?: string },
  // ) {
  //   return this.queriesService.getBasePendingDispatches({
  //     zoneId: query.zoneId,
  //     limit: query.limit ? parseInt(query.limit, 100) : undefined,
  //     page: query.page ? parseInt(query.page, 100) : undefined,
  //   });
  // }

  // @Get('courier/command/pending-dispatches')
  // @Public()
  // getAvailableDispatchesForCourier(
  //   @Query() query: { zoneId?: string; limit?: string; page?: string },
  // ) {
  //   return this.queriesService.getAvailableDispatchesForCourier({
  //     zoneId: query.zoneId,
  //     limit: query.limit ? parseInt(query.limit, 10) : undefined,
  //     page: query.page ? parseInt(query.page, 10) : undefined,
  //   });
  // }

  // // Búsqueda general con filtros cruzados para la V2
  // @Get()
  // @Public()
  // async findMany(
  //   @Query('businessStatus')
  //   businessStatus?: BusinessCommandStatusV2,

  //   @Query('logisticsStatus')
  //   logisticsStatus?: LogisticsCommandStatusV2,

  //   @Query('businessId')
  //   businessId?: string,

  //   @Query('orderId')
  //   orderId?: string,

  //   @Query('zoneId')
  //   zoneId?: string,

  //   @Query('from')
  //   from?: string,

  //   @Query('to')
  //   to?: string,

  //   @Query('page', new DefaultValuePipe(1), ParseIntPipe)
  //   page?: number,

  //   @Query('limit', new DefaultValuePipe(50), ParseIntPipe)
  //   limit?: number,
  // ) {
  //   return this.queriesService.findMany({
  //     businessStatus,
  //     logisticsStatus,
  //     businessId,
  //     orderId,
  //     zoneId,
  //     from: from ? new Date(from) : undefined,
  //     to: to ? new Date(to) : undefined,
  //     page,
  //     limit,
  //   });
  // }
}
