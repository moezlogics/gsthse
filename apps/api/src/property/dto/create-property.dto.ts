import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreatePropertyDto {
  @IsOptional()
  @IsEnum(['rent'])
  listingType: 'rent' = 'rent';

  /** Guest houses only. */
  @IsOptional()
  @IsEnum(['guest-house'])
  propertyType: 'guest-house' = 'guest-house';

  @IsOptional()
  @IsString()
  slug?: string;

  @IsMongoId()
  area: string;

  @IsString()
  title: string;

  @IsString()
  location: string;

  /** Rooms the guest house lets out (0 = not stated). */
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bedrooms: number;

  /** Rooms with an attached bathroom. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bathrooms: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  areaSize: number = 0;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxGuests?: number;

  @IsOptional()
  @IsString()
  checkInTime?: string;

  @IsOptional()
  @IsString()
  checkOutTime?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  marla?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  kanal?: number;

  /** Square feet in the marla the size was entered in: 225, 250 or 272.25. */
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  marlaSqft?: number;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  contactNumber?: string;

  @IsOptional()
  @IsString()
  whatsappNumber?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  longitude?: number;
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  existingPhotos?: string[];

  /** Media-library URL of the walkthrough video, and its poster frame. */
  @IsOptional()
  @IsString()
  videoUrl?: string;

  @IsOptional()
  @IsString()
  videoPosterUrl?: string;

  // Allow caller to request draft on create/update.
  // Note: backend still enforces role-based permissions (e.g. only ADMIN/owner
  // can publish directly; non-admin save-as-draft is allowed).
  @IsOptional()
  @IsEnum(['pending', 'approved', 'rejected', 'draft'])
  status?: 'pending' | 'approved' | 'rejected' | 'draft';
}
