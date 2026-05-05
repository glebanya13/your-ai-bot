import { logger } from '../utils/logger.js';

export class CommandHandler {
    constructor(commands = []) {
        this.commands = new Map();
        this.callbackHandlers = new Map();
        this.registerCommands(commands);
    }

    /**
     * Регистрация команд
     * @param {Array<BaseCommand>} commands - Массив команд
     */
    registerCommands(commands) {
        for (const cmd of commands) {
            this.commands.set(cmd.command, cmd);
            logger.info({ command: cmd.command }, 'Command registered');
        }
    }

    /**
     * Регистрация обработчика callback
     * @param {string} pattern - Паттерн для callback_data
     * @param {Function} handler - Функция-обработчик
     */
    registerCallback(pattern, handler) {
        this.callbackHandlers.set(pattern, handler);
        logger.info({ pattern }, 'Callback handler registered');
    }

    /**
     * Обработка callback-запроса
     * @param {string} data - callback_data
     * @param {Object} context - Контекст выполнения
     * @returns {Promise<boolean>} Была ли обработана команда
     */
    async handleCallback(data, context) {
        // Ищем точное совпадение
        if (this.callbackHandlers.has(data)) {
            const handler = this.callbackHandlers.get(data);
            await handler(context);
            return true;
        }

        // Ищем по префиксу (например, "model:select:gpt-4")
        for (const [pattern, handler] of this.callbackHandlers.entries()) {
            if (data.startsWith(pattern + ':')) {
                await handler(context, data);
                return true;
            }
        }

        return false;
    }

    /**
     * Обработка сообщения
     * @param {Object} message - Сообщение от Telegram
     * @param {Object} bot - Экземпляр бота
     * @param {Object} session - Сессия пользователя
     * @returns {Promise<boolean>} Была ли обработана команда
     */
    async handle(message, bot, session = {}) {
        const text = message.text || '';
        
        // Проверяем, является ли сообщение командой
        if (!text.startsWith('/')) {
            return false;
        }

        // Извлекаем команду
        const commandMatch = text.match(/^\/(\w+)/);
        if (!commandMatch) {
            return false;
        }

        const commandName = commandMatch[1];
        const command = this.commands.get(commandName);

        if (!command) {
            logger.warn({ command: commandName }, 'Unknown command');
            return false;
        }

        try {
            const context = {
                message,
                bot,
                session,
            };

            const handled = await command.execute(context);
            return handled;
        } catch (error) {
            logger.error(
                { error: error.message, stack: error.stack, command: commandName },
                'Error executing command'
            );
            
            try {
                await bot.sendMessage(
                    message.chat.id,
                    '❌ Произошла ошибка при выполнении команды. Попробуйте позже.',
                    { reply_to_message_id: message.message_id }
                );
            } catch (e) {
                logger.error({ error: e.message }, 'Failed to send error message');
            }
            
            return true;
        }
    }
}

