import { logger } from './utils/logger.js';
import { config } from './config/index.js';
import { AIClient } from './clients/ai-client.js';
import { ImageClient } from './clients/image-client.js';
import { TelegramBot } from './bot/telegram-bot.js';
import { StartCommand } from './commands/start.js';
import { ChatCommand } from './commands/chat.js';
import { HelpCommand } from './commands/help.js';
import { ImageCommand } from './commands/image.js';
import { MenuCommand, MenuCallbackHandler } from './commands/menu.js';
import { ModelsCommand } from './commands/models.js';
import { SessionService } from './services/session-service.js';
import { RequestGuard } from './utils/request-guard.js';

async function main() {
    try {
        logger.info('Starting Telegram AI Bot...');

        // Инициализация сервисов
        const sessionService = new SessionService();
        const requestGuard = new RequestGuard();
        requestGuard.startCleanup();
        logger.info('Services initialized');

        // Инициализация клиентов
        const aiClient = new AIClient();
        const imageClient = new ImageClient();
        logger.info('AI clients initialized');

        // Доступные модели
        const availableModels = [
            { name: 'deepseek-r1', label: 'DeepSeek R1' },
            { name: 'gpt-4', label: 'GPT-4' },
            { name: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
            { name: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
            { name: 'gemini-pro', label: 'Gemini Pro' },
        ];

        // Создание команд
        const commands = [
            new StartCommand(),
            new MenuCommand(availableModels),
            new ChatCommand(aiClient, sessionService, requestGuard),
            new ImageCommand(imageClient, sessionService, requestGuard),
            new ModelsCommand(availableModels),
        ];

        // Добавляем команду help после создания всех команд
        commands.push(new HelpCommand(commands));

        // Создание и запуск бота
        const bot = new TelegramBot(commands);

        // Инициализация обработчиков callback (кнопок)
        const menuHandler = new MenuCallbackHandler(aiClient, imageClient, availableModels, sessionService);
        menuHandler.initialize(bot.commandHandler);

        bot.start();

        logger.info('Bot is running. Press Ctrl+C to stop.');

        // Обработка сигналов для корректного завершения
        process.on('SIGINT', () => {
            logger.info('Received SIGINT, shutting down gracefully...');
            bot.stop();
            process.exit(0);
        });

        process.on('SIGTERM', () => {
            logger.info('Received SIGTERM, shutting down gracefully...');
            bot.stop();
            process.exit(0);
        });
    } catch (error) {
        logger.error({ error: error.message, stack: error.stack }, 'Failed to start bot');
        process.exit(1);
    }
}

main();

