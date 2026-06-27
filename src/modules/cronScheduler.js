const cron = require('node-cron');
const recuperacionService = require('../services/recuperacionService');
const logger = require('../utils/logger');

/**
 * Daily cron job: runs every day at 1:00 AM
 * Processes overdue installments and updates delinquency bands.
 * Auto-transitions: >= 121 days -> Judicial, >= 180 days -> Castigo
 */
const initScheduler = () => {
  // Run every day at 01:00 AM
  cron.schedule('0 1 * * *', async () => {
    logger.info('[CRON] Starting daily mora processing job...');
    try {
      const result = await recuperacionService.procesarMoraDiaria();
      logger.info(`[CRON] Mora processing done: ${result.procesadas}/${result.total} installments processed.`);
    } catch (err) {
      logger.error('[CRON] Error in mora processing job:', err.message);
    }
  }, {
    timezone: 'America/Lima',
  });

  // Weekly cleanup of expired refresh tokens (every Sunday at 2:00 AM)
  cron.schedule('0 2 * * 0', async () => {
    const prisma = require('../config/database');
    try {
      const result = await prisma.refresh_tokens.deleteMany({
        where: { expires_at: { lt: new Date() } },
      });
      logger.info(`[CRON] Cleaned up ${result.count} expired refresh tokens.`);
    } catch (err) {
      logger.error('[CRON] Error cleaning refresh tokens:', err.message);
    }
  }, { timezone: 'America/Lima' });

  logger.info('[CRON] Schedulers initialized.');
};

module.exports = { initScheduler };
