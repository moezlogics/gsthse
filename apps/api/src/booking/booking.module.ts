import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Property, PropertySchema } from '@rent-ghar/db/schemas/property.schema';
import { User, UserSchema } from '@rent-ghar/db/schemas/user.schema';
import {
  BookedNight, BookedNightSchema, Booking, BookingSchema, ExternalBlock, ExternalBlockSchema, StayDay, StayDaySchema,
} from '@rent-ghar/db/schemas/booking.schema';
import { StorageModule } from '../../../../packages/storage/storage.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { AvailabilityService } from './availability.service';
import { BookingService } from './booking.service';
import { BookingSettingsService } from './booking-settings.service';
import { BookingController, IcalController } from './booking.controller';
import { IcalService } from './ical.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Booking.name, schema: BookingSchema },
      { name: BookedNight.name, schema: BookedNightSchema },
      { name: StayDay.name, schema: StayDaySchema },
      { name: ExternalBlock.name, schema: ExternalBlockSchema },
      { name: Property.name, schema: PropertySchema },
      { name: User.name, schema: UserSchema },
    ]),
    StorageModule,
    SubscriptionModule,
  ],
  controllers: [BookingController, IcalController],
  providers: [AvailabilityService, BookingService, BookingSettingsService, IcalService],
  exports: [AvailabilityService, BookingService],
})
export class BookingModule {}
