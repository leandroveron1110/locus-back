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

  @IsOptional()
  @IsNumber()
  distanceKm?: number;
  @IsOptional()
  @IsNumber()
  quotedCost?: number;
  @IsOptional()
  @IsNumber()
  paymentAmount?: number;
}

export class CreateDeliveryBusinessCommandDtoV2 {
  @IsString()
  deliveryCompanyId!: string;

  @IsOptional()
  @IsString()
  businessId?: string;

  @IsOptional()
  @IsString()
  logisticsOriginId?: string

  @IsOptional()
  @IsString()
  orderId?: string;

  @IsOptional()
  @IsString()
  originName?: string;

  @IsString()
  originAddress!: string;

  @IsNumber()
  originLatitude!: number;

  @IsNumber()
  originLongitude!: number;

  @IsOptional()
  @IsString()
  notes?: string;

  // Datos de las Stops
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDeliveryStopDto)
  stops: CreateDeliveryStopDto[];
}
