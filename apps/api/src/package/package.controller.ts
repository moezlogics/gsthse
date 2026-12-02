import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { PackageService } from './package.service';
import { CreatePackageDto, UpdatePackageDto } from '@rent-ghar/types/package';
import { PackageDocument } from '@rent-ghar/db/schemas/package.schema';
import { JwtAuthGuard } from '../auth/strategies/jwt-auth.guard';
import { AdminGuard } from '../auth/guards/admin.guard';
import { PLAN_BENEFITS } from '../setup/setup-content';

@Controller('packages')
export class PackageController {
  constructor(private readonly packageService: PackageService) {}

  @Get()
  async findAll() {
    return this.packageService.findAll();
  }

  @Get('all')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async findAllIncludingInactive() {
    return this.packageService.findAllIncludingInactive();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.packageService.findOne(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, AdminGuard)
  async create(@Body() dto: CreatePackageDto) {
    return this.packageService.create(dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async update(@Param('id') id: string, @Body() dto: UpdatePackageDto) {
    return this.packageService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async delete(@Param('id') id: string) {
    return this.packageService.delete(id);
  }

  @Post('seed')
  @UseGuards(JwtAuthGuard, AdminGuard)
  async seed() {
    // The guest house plans; their benefits and wording come from setup-content.ts (PLAN_BENEFITS).
    const plan = (key: string) => ({ ...PLAN_BENEFITS[key]!.perks, description: PLAN_BENEFITS[key]!.description, features: PLAN_BENEFITS[key]!.features });
    const packages = [
      { name: 'Free', price: 0, duration: 30, propertyLimit: 1, featuredListings: 0, photosPerProperty: 8, isActive: true, ...plan('free') },
      { name: 'Starter', price: 1999, duration: 30, propertyLimit: 3, featuredListings: 1, photosPerProperty: 15, isActive: true, ...plan('starter') },
      { name: 'Business', price: 4999, duration: 30, propertyLimit: 10, featuredListings: 3, photosPerProperty: 20, isActive: true, ...plan('business') },
      { name: 'Group', price: 9999, duration: 30, propertyLimit: 25, featuredListings: 8, photosPerProperty: 25, isActive: true, ...plan('group') },
    ];

    const created: PackageDocument[] = [];
    for (const pkg of packages) {
      const result = await this.packageService.create(pkg);
      created.push(result);
    }

    return {
      success: true,
      message: `Successfully seeded ${created.length} packages`,
      packages: created,
    };
  }
}
