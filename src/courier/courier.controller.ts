import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CourierCommandService } from './courier-command.service';
import { CourierQueryService } from './courier-query.service';

import { ChangeCourierPasswordDto } from './dto/change-courier-password.dto';
import { CreateCourierDto } from './dto/create-courier.dto';
import { LoginCourierDto } from './dto/login-courier.dto';
import { SetWorkingStateDto } from './dto/set-working-state.dto';
import { UpdateCourierDto } from './dto/update-courier.dto';

import { Public } from 'src/auth/decorators/public.decorator';
import { GetAvailableStopsDto } from './dto/get-available-stops.dto';

@Controller('couriers')
export class CourierController {
  constructor(
    private readonly courierCommand: CourierCommandService,
    private readonly courierQuery: CourierQueryService,
  ) {}

  // ==================================================
  // REGISTRATION & AUTHENTICATION
  // ==================================================

  @Post()
  @Public()
  create(@Body() dto: CreateCourierDto) {
    return this.courierCommand.create(dto);
  }

  @Post('login')
  @Public()
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginCourierDto) {
    return this.courierCommand.login(dto.dni, dto.password);
  }

  // ==================================================
  // COURIER APP
  // ==================================================

  /**
   * Obtiene las entregas disponibles para un cadete
   * dentro de su nodo operativo actual.
   */
  @Get(':courierId/available-stops')
  @Public()
  getAvailableStops(
    @Param('courierId') courierId: string,
    @Query() dto: GetAvailableStopsDto,
  ) {
    return this.courierQuery.getAvailableStops({
      courierId,
      companyId: dto.companyId,
      nodeId: dto.nodeId,
    });
  }

  @Get(':courierId/stops')
  @Public()
  getStops(
    @Param('courierId') courierId: string,
    @Query() dto: { companyId: string },
  ) {
    return this.courierQuery.getStops({
      courierId,
      companyId: dto.companyId,
    });
  }

  // ==================================================
  // COURIER ADMINISTRATION
  // ==================================================

  @Get()
  @Public()
  findAll() {
    return this.courierQuery.findAll();
  }

  @Get('working')
  @Public()
  findWorkingCouriers() {
    return this.courierQuery.findWorkingCouriers();
  }

  @Get(':id')
  @Public()
  findById(@Param('id') id: string) {
    return this.courierQuery.findById(id);
  }

  @Get('company/:deliveryCompanyId')
  @Public()
  findByDeliveryCompany(@Param('deliveryCompanyId') deliveryCompanyId: string) {
    return this.courierQuery.findByDeliveryCompany(deliveryCompanyId);
  }

  @Patch(':id')
  @Public()
  update(@Param('id') id: string, @Body() dto: UpdateCourierDto) {
    return this.courierCommand.update(id, dto);
  }

  @Patch(':id/working-state')
  @Public()
  setWorkingState(@Param('id') id: string, @Body() dto: SetWorkingStateDto) {
    return this.courierCommand.setWorkingState(id, dto.isAvailable);
  }

  @Patch(':id/activate')
  @Public()
  activate(@Param('id') id: string) {
    return this.courierCommand.activate(id);
  }

  @Patch(':id/deactivate')
  @Public()
  deactivate(@Param('id') id: string) {
    return this.courierCommand.deactivate(id);
  }

  @Patch(':id/suspend')
  @Public()
  suspend(@Param('id') id: string) {
    return this.courierCommand.suspend(id);
  }

  @Patch(':id/ban')
  @Public()
  ban(@Param('id') id: string) {
    return this.courierCommand.ban(id);
  }

  @Patch(':id/current-node')
  @Public()
  setCurrentNode(
    @Param('id') id: string,
    @Body() dto: { nodeId?: string | null },
  ) {
    return this.courierCommand.setCurrentNode(id, dto.nodeId ?? null);
  }

  @Patch(':id/password')
  @Public()
  changePassword(
    @Param('id') id: string,
    @Body() dto: ChangeCourierPasswordDto,
  ) {
    return this.courierCommand.changePassword(id, dto);
  }
}
