import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { LogisticsOriginCommand } from '../services/commands/logistics-origin.command';
import { LogisticsOriginQuery } from '../services/querys/logistics-origin.query';
import {
  CreateLogisticsOriginDto,
  UpdateLogisticsOriginDto,
} from '../dto/create-logistics-origin.dto';
import { Public } from 'src/auth/decorators/public.decorator';
import { CreateLogisticsOriginAccountDto } from '../dto/create-logistics-origin-account.dto';
import { LogisticsOriginAccountService } from '../services/commands/logistics-origin-account.service';

@Controller('logistics-origin')
export class LogisticsOriginController {
  constructor(
    private readonly command: LogisticsOriginCommand,
    private readonly query: LogisticsOriginQuery,
    private readonly logisticsOriginAccountService: LogisticsOriginAccountService,
  ) {}

  /**
   * Crear un origen logístico.
   */
  @Post()
  @Public()
  async create(@Body() dto: CreateLogisticsOriginDto) {
    return this.command.create(dto.deliveryCompanyId, dto);
  }

  @Post('register/logistics-origin')
  @Public()
  async registerLogisticsOrigin(@Body() dto: CreateLogisticsOriginAccountDto) {
    return this.logisticsOriginAccountService.createAccount(dto);
  }

  /**
   * Obtener todos los orígenes de una empresa logística.
   */
  @Get()
  @Public()
  async findAll() {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;
    console.log(process.env.DELIVERY_COMPANY_ID);
    if (deliveryCompanyId)
      return this.query.findAllByDeliveryCompanyId(deliveryCompanyId);
  }

  /**
   * Obtener un origen específico.
   */
  @Get(':id')
  @Public()
  async findOne(@Param('id') id: string) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

    if (deliveryCompanyId) return this.query.findById(id, deliveryCompanyId);
  }

  @Get('business/:id')
  @Public()
  async findOneByBusinessId(@Param('id') id: string) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;

    console.log(`deliverycompanyid -> ${deliveryCompanyId}`);

    if (!deliveryCompanyId) {
      throw new Error(`No exite la compania`);
    }

    return this.query.findOneByBusinessId(id, deliveryCompanyId);
  }

  /**
   * Actualizar un origen.
   */
  @Patch(':id')
  @Public()
  async update(@Param('id') id: string, @Body() dto: UpdateLogisticsOriginDto) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;
    console.log(process.env.DELIVERY_COMPANY_ID);
    if (deliveryCompanyId)
      return this.command.update(id, deliveryCompanyId, dto);
  }

  /**
   * Eliminar un origen.
   */
  @Delete(':id')
  @Public()
  async delete(@Param('id') id: string) {
    const deliveryCompanyId = process.env.DELIVERY_COMPANY_ID;
    console.log(process.env.DELIVERY_COMPANY_ID);
    if (deliveryCompanyId) return this.command.delete(id, deliveryCompanyId);
  }
}
