import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { Bot, InlineKeyboard, Keyboard } from 'grammy';
import { extname } from 'path';
import { ContactsService } from 'src/contacts/contacts.service';
import { StorefrontAccessService } from 'src/storefront-access/storefront-access.service';
import { DataSource } from 'typeorm';

@Injectable()
export class BotService implements OnModuleInit, OnModuleDestroy {
  bot!: Bot;

  private readonly logger = new Logger(BotService.name);
  private readonly pollingLockName = 'sendvich_bot_polling_lock';
  private pollingLockAcquired = false;

  constructor(
    private readonly dataSource: DataSource,
    private readonly contactsService: ContactsService,
    private readonly storefrontAccessService: StorefrontAccessService,
  ) {}

  private getWebAppUrl() {
    const rawUrl = process.env.WEB_APP_URL?.trim();

    if (!rawUrl) {
      throw new Error('WEB_APP_URL environment variable is required');
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      throw new Error('WEB_APP_URL must be a valid absolute URL');
    }

    if (parsedUrl.protocol !== 'https:') {
      throw new Error('WEB_APP_URL must use https');
    }

    return parsedUrl.toString();
  }

  private async acquirePollingLock() {
    const rows = await this.dataSource.query(
      'SELECT GET_LOCK(?, 0) AS locked',
      [this.pollingLockName],
    );
    const locked = Number(rows?.[0]?.locked ?? 0) === 1;

    this.pollingLockAcquired = locked;
    return locked;
  }

  private async releasePollingLock() {
    if (!this.pollingLockAcquired) {
      return;
    }

    try {
      await this.dataSource.query('SELECT RELEASE_LOCK(?) AS released', [
        this.pollingLockName,
      ]);
    } catch (error) {
      this.logger.warn(
        `Failed to release Telegram polling lock: ${String(error)}`,
      );
    } finally {
      this.pollingLockAcquired = false;
    }
  }

  private escapeTelegramHtml(value: string | null | undefined) {
    return String(value ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;');
  }

  private hasUnsupportedContactPhotoFormat(photoName: string) {
    try {
      return extname(new URL(photoName).pathname).toLowerCase() === '.avif';
    } catch {
      return extname(photoName).toLowerCase() === '.avif';
    }
  }

  private buildContactCaption(contact: {
    name: string;
    position: string;
    phoneNumber: string;
  }) {
    return [
      `<b>${this.escapeTelegramHtml(contact.name)}</b>`,
      this.escapeTelegramHtml(contact.position),
      `📞 ${this.escapeTelegramHtml(contact.phoneNumber)}`,
    ].join('\n');
  }

  async onModuleInit() {
    if (process.env.BOT_ENABLED === 'false') {
      this.logger.warn('Telegram bot polling is disabled via BOT_ENABLED=false');
      return;
    }

    const token = process.env.BOT_TOKEN;
    if (!token) {
      throw new Error('BOT_TOKEN environment variable is required');
    }

    if (!(await this.acquirePollingLock())) {
      this.logger.warn(
        'Telegram bot polling was skipped because another instance already holds the lock.',
      );
      return;
    }

    const webAppUrl = this.getWebAppUrl();

    this.bot = new Bot(token);
    this.bot.catch((error) => {
      this.logger.error(`Telegram bot error: ${String(error.error)}`);
    });

    this.bot.command('start', (ctx) => {
      const menuKeyboard = new Keyboard()
        .text('Mahsulotlar qatalogi')
        .text('Telefon raqamlarimiz')
        .resized();

      return ctx.reply(
        "Salom hurmatli mijoz. Bu bot orqali siz bizning mahsulotlarimizni sotib olishga so'rov qoldirishingiz mumkin.",
        {
          reply_markup: menuKeyboard,
        },
      );
    });

    this.bot.hears('Mahsulotlar qatalogi', async (ctx) => {
      const entryUrl = this.storefrontAccessService.createEntryUrl(
        webAppUrl,
        ctx.from?.id ?? '0',
      );
      const keyboard = new InlineKeyboard().webApp(
        'Открыть каталог',
        entryUrl,
      );

      await ctx.reply('📂 Нажмите на кнопку ниже "Открыть каталог"', {
        reply_markup: keyboard,
      });
    });

    this.bot.hears('Telefon raqamlarimiz', async (ctx) => {
      const contacts = await this.contactsService.findAll();

      if (!contacts.length) {
        await ctx.reply("Hozircha kontaktlar qo'shilmagan.");
        return;
      }

      await ctx.reply(
        "Bizning xodimlarimiz bilan bog'lanish uchun telefon raqamlarimiz:",
      );

      for (const contact of contacts) {
        const caption = this.buildContactCaption(contact);

        if (!contact.photoName) {
          await ctx.reply(caption, { parse_mode: 'HTML' });
          continue;
        }

        if (this.hasUnsupportedContactPhotoFormat(contact.photoName)) {
          this.logger.warn(
            `Skipping unsupported contact photo format for ${contact.id}: ${contact.photoName}`,
          );
          await ctx.reply(caption, { parse_mode: 'HTML' });
          continue;
        }

        try {
          const photoUrl = new URL(contact.photoName, webAppUrl).toString();

          await ctx.replyWithPhoto(photoUrl, {
            caption,
            parse_mode: 'HTML',
          });
        } catch (error) {
          this.logger.warn(
            `Failed to send contact photo for ${contact.id}: ${String(error)}`,
          );
          await ctx.reply(caption, { parse_mode: 'HTML' });
        }
      }
    });

    this.bot.start();
    this.logger.log('Telegram bot polling started');
  }

  async onModuleDestroy() {
    if (this.bot) {
      this.bot.stop();
    }

    await this.releasePollingLock();
  }
}
