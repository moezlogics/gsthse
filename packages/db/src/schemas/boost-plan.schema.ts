import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

/**
 * A boost an owner buys for one guest house, like an OLX "Featured ad": one
 * listing, one placement, a number of days. The admin sets the prices.
 *
 *  top   — above the other guest houses in its city and area, with a Featured tag
 *  home  — in the homepage's "Featured guest houses" row
 */
export const BOOST_PLACEMENTS = ['top', 'home'] as const;
export type BoostPlacement = (typeof BOOST_PLACEMENTS)[number];

export type BoostPlanDocument = BoostPlan & Document;

@Schema({ timestamps: true, collection: 'boost_plans' })
export class BoostPlan {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ type: String, required: true, enum: BOOST_PLACEMENTS })
  placement: BoostPlacement;

  @Prop({ required: true, min: 1, max: 365 })
  days: number;

  /** PKR. */
  @Prop({ required: true, min: 0 })
  price: number;

  /** Marked "Best value" on the card. */
  @Prop({ default: false })
  highlight: boolean;

  @Prop({ default: true, index: true })
  isActive: boolean;

  @Prop({ default: 0 })
  order: number;
}

export const BoostPlanSchema = SchemaFactory.createForClass(BoostPlan);
