import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Property, PropertySchema } from '@rent-ghar/db/schemas/property.schema';
import { User, UserSchema } from '@rent-ghar/db/schemas/user.schema';
import { Booking, BookingSchema } from '@rent-ghar/db/schemas/booking.schema';
import { BoostPlan, BoostPlanSchema } from '@rent-ghar/db/schemas/boost-plan.schema';
import { BillingInvoice, BillingInvoiceSchema } from '@rent-ghar/db/schemas/billing-invoice.schema';
import { Subscription, SubscriptionSchema } from '@rent-ghar/db/schemas/subscription.schema';
import { SubscriptionModule } from '../subscription/subscription.module';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Property.name, schema: PropertySchema },
      { name: User.name, schema: UserSchema },
      { name: Booking.name, schema: BookingSchema },
      { name: BoostPlan.name, schema: BoostPlanSchema },
      { name: BillingInvoice.name, schema: BillingInvoiceSchema },
      { name: Subscription.name, schema: SubscriptionSchema },
    ]),
    SubscriptionModule,
  ],
  controllers: [BillingController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
