import { CreateCashRegisterPaymentMethodDto } from "./create-cash-register-payment-method.dto";

export interface UpdateCashRegisterPaymentMethodDto extends Partial<CreateCashRegisterPaymentMethodDto> {
    id?: string
}