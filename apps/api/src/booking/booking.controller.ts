import {
  BadRequestException, Body, Controller, Delete, Get, Header, HttpCode, Param, Patch, Post, Query, Request, Res, UploadedFile, UseGuards, UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/strategies/jwt-auth.guard';
import { StorageService } from '@rent-ghar/storage/storage.service';
import { BookingService } from './booking.service';
import { BookingSettingsService } from './booking-settings.service';
import { IcalService } from './ical.service';

const actor = (req: any) => ({ userId: req.user?.userId, role: req.user?.role });

@Controller('bookings')
export class BookingController {
  constructor(
    private readonly bookings: BookingService,
    private readonly settings: BookingSettingsService,
    private readonly ical: IcalService,
    private readonly storage: StorageService,
  ) {}

  /* ── public: the booking widget ── */

  @Get('calendar/:propertyId')
  @Header('Cache-Control', 'public, max-age=30')
  calendar(@Param('propertyId') id: string, @Query('from') from?: string) {
    return this.bookings.calendar(id, from);
  }

  @Get('quote/:propertyId')
  quote(@Param('propertyId') id: string, @Query('checkIn') checkIn: string, @Query('checkOut') checkOut: string) {
    return this.bookings.quote(id, checkIn, checkOut);
  }

  /* ── guest ── */

  /** Booking needs an account (made inside the booking sheet), so every stay is in someone's trips. */
  @Post()
  @UseGuards(JwtAuthGuard)
  @Throttle({ short: { limit: 2, ttl: 1000 }, medium: { limit: 10, ttl: 60_000 }, long: { limit: 40, ttl: 3_600_000 } })
  create(@Request() req, @Body() dto: any) {
    return this.bookings.create(dto, req.user);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  my(@Request() req) {
    return this.bookings.mine(req.user.userId);
  }

  @Get('ref/:ref')
  byRef(@Param('ref') ref: string, @Query('t') t: string) {
    return this.bookings.byRef(ref, t);
  }

  @Post('ref/:ref/cancel')
  @HttpCode(200)
  cancel(@Param('ref') ref: string, @Body() dto: any) {
    return this.bookings.cancelByGuest(ref, dto.t, dto.reason);
  }

  @Post('ref/:ref/stayed')
  @HttpCode(200)
  @Throttle({ medium: { limit: 5, ttl: 60_000 } })
  stayed(@Param('ref') ref: string, @Body() dto: any) {
    return this.bookings.disputeStay(ref, dto.t, dto.note);
  }

  @Post('ref/:ref/advance')
  @HttpCode(200)
  advance(@Param('ref') ref: string, @Body() dto: any) {
    return this.bookings.submitAdvance(ref, dto.t, dto);
  }

  /** The advance screenshot — the booking's secret is the permission. */
  @Post('ref/:ref/upload')
  @Throttle({ medium: { limit: 6, ttl: 60_000 } })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 8 * 1024 * 1024 } }))
  async upload(@Param('ref') ref: string, @Query('t') t: string, @UploadedFile() file: Express.Multer.File) {
    await this.bookings.byRef(ref, t);
    if (!file || !/^image\/(jpeg|png|webp|heic|heif)$/.test(file.mimetype)) throw new BadRequestException('Please attach a photo or screenshot (JPG, PNG or WebP).');
    const key = await this.storage.upload(file, `payments/${new Date().getFullYear()}`);
    return { url: this.storage.getUrl(key) };
  }

  /* ── owner: the no-login link from the notification / WhatsApp ── */

  @Get('owner-link/:ref')
  @Throttle({ medium: { limit: 30, ttl: 60_000 } })
  ownerLink(@Param('ref') ref: string, @Query('t') t: string) {
    return this.bookings.byOwnerLink(ref, t);
  }

  @Post('owner-link/:ref')
  @HttpCode(200)
  @Throttle({ medium: { limit: 10, ttl: 60_000 } })
  ownerLinkAction(@Param('ref') ref: string, @Body() dto: any) {
    return this.bookings.ownerLinkAction(ref, dto.t, dto);
  }

  /* ── owner (dashboard) and admin ── */

  @Get('manage')
  @UseGuards(JwtAuthGuard)
  list(@Request() req, @Query() q: Record<string, any>) {
    return this.bookings.list(actor(req), q);
  }

  @Get('manage/stats')
  @UseGuards(JwtAuthGuard)
  stats(@Request() req, @Query('propertyId') propertyId?: string) {
    return this.bookings.stats(actor(req), propertyId);
  }

  @Post('manage')
  @UseGuards(JwtAuthGuard)
  manual(@Request() req, @Body() dto: any) {
    return this.bookings.createManual(actor(req), dto);
  }

  @Get('manage/listings')
  @UseGuards(JwtAuthGuard)
  listings(@Request() req) {
    return this.settings.listings(actor(req));
  }

  @Get('manage/calendar/:propertyId')
  @UseGuards(JwtAuthGuard)
  ownerCalendar(@Request() req, @Param('propertyId') id: string, @Query('from') from?: string, @Query('months') months?: string) {
    return this.bookings.ownerCalendar(actor(req), id, from, Number(months) || 3);
  }

  @Patch('manage/calendar/:propertyId')
  @UseGuards(JwtAuthGuard)
  setDays(@Request() req, @Param('propertyId') id: string, @Body() dto: any) {
    return this.bookings.setDays(actor(req), id, dto);
  }

  @Get('manage/settings/:propertyId')
  @UseGuards(JwtAuthGuard)
  getSettings(@Request() req, @Param('propertyId') id: string) {
    return this.settings.get(actor(req), id);
  }

  @Patch('manage/settings/:propertyId')
  @UseGuards(JwtAuthGuard)
  saveSettings(@Request() req, @Param('propertyId') id: string, @Body() dto: any) {
    return this.settings.save(actor(req), id, dto);
  }

  @Post('manage/ical/:propertyId')
  @UseGuards(JwtAuthGuard)
  async addFeed(@Request() req, @Param('propertyId') id: string, @Body() dto: any) {
    await this.bookings.assertManages(actor(req), id);
    return this.ical.addFeed(id, dto);
  }

  @Delete('manage/ical/:propertyId/:feedId')
  @UseGuards(JwtAuthGuard)
  async removeFeed(@Request() req, @Param('propertyId') id: string, @Param('feedId') feedId: string) {
    await this.bookings.assertManages(actor(req), id);
    return this.ical.removeFeed(id, feedId);
  }

  @Post('manage/ical/:propertyId/sync')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @Throttle({ medium: { limit: 6, ttl: 60_000 } })
  async syncFeeds(@Request() req, @Param('propertyId') id: string) {
    await this.bookings.assertManages(actor(req), id);
    return this.ical.syncNow(id);
  }

  @Post('manage/ical/:propertyId/reset')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async resetExport(@Request() req, @Param('propertyId') id: string) {
    await this.bookings.assertManages(actor(req), id);
    await this.ical.resetExport(id);
    return this.ical.feeds(id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  setStatus(@Request() req, @Param('id') id: string, @Body() dto: any) {
    return this.bookings.setStatus(actor(req), id, dto);
  }

  @Patch(':id/advance')
  @UseGuards(JwtAuthGuard)
  setAdvance(@Request() req, @Param('id') id: string, @Body() dto: any) {
    return this.bookings.setAdvance(actor(req), id, dto);
  }

  @Patch(':id/note')
  @UseGuards(JwtAuthGuard)
  setNote(@Request() req, @Param('id') id: string, @Body() dto: any) {
    return this.bookings.setNote(actor(req), id, dto);
  }

  @Patch(':id/dates')
  @UseGuards(JwtAuthGuard)
  setDates(@Request() req, @Param('id') id: string, @Body() dto: any) {
    return this.bookings.setDates(actor(req), id, dto);
  }
}

/** /api/ical/<token>.ics — the export feed Airbnb and Booking.com read. */
@Controller('ical')
export class IcalController {
  constructor(private readonly ical: IcalService) {}

  @Get(':token')
  async feed(@Param('token') token: string, @Res() res: Response) {
    const body = await this.ical.feed(token);
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(body);
  }
}
