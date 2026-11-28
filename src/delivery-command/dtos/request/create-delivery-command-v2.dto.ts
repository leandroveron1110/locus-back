
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { CommandSource } from 'src/cores/delivery-command-core/public';

export class CreateDeliveryStopDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  destinationAddress?: string;

  @IsOptional()
  @IsNumber()
  destinationLatitude?: number;

  @IsOptional()
  @IsNumber()
  destinationLongitude?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class CreateDeliveryCommandDtoV2 {
  // Datos del Command
  @IsEnum(CommandSource)
  source: CommandSource;
  
  @IsString()
  deliveryCompanyId!: string;

  @IsOptional()
  @IsString()
  businessId?: string;

  @IsOptional()
  @IsString()
  logisticsOriginId?: string;

  @IsOptional()
  @IsString()
  orderId?: string;

  @IsOptional()
  @IsString()
  originName?: string;

  @IsOptional()
  @IsString()
  originAddress?: string;

  @IsOptional()
  @IsNumber()
  originLatitude?: number;

  @IsOptional()
  @IsNumber()
  originLongitude?: number;

  @IsOptional()
  @IsString()
  nodeId?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  @IsOptional()
  @IsString()
  externalId?: string;

  // Datos de las Stops
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDeliveryStopDto)
  stops: CreateDeliveryStopDto[];
}
