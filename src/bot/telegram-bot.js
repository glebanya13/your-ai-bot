import TelegramBotAPI from 'node-telegram-bot-api';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';
import { CommandHandler } from './command-handler.js';

export class TelegramBot {
    constructor(commands = []) {
        this.token = config.telegram.token;
        this.bot = new TelegramBotAPI(this.token, { polling: true });
        this.commandHandler = new CommandHandler(commands);
        
        this.setupEventHandlers();
        
        logger.info('Telegram bot initialized');
    }

    /**
     * Настройка обработчиков событий
     */
    setupEventHandlers() {
        // Обработка текстовых сообщений
        this.bot.on('message', async (msg) => {
            try {
                await this.handleMessage(msg);
            } catch (error) {
                logger.error({ error: error.message, stack: error.stack }, 'Error handling message');
            }
        });

        // Обработка callback-запросов (кнопки)
        this.bot.on('callback_query', async (query) => {
            try {
                await this.handleCallbackQuery(query);
            } catch (error) {
                logger.error({ error: error.message, stack: error.stack }, 'Error handling callback query');
            }
        });

        // Обработка ошибок
        this.bot.on('polling_error', (error) => {
            logger.error({ error: error.message }, 'Polling error');
        });

        // Обработка ошибок при отправке сообщений
        this.bot.on('error', (error) => {
            logger.error({ error: error.message }, 'Bot error');
        });
    }

    /**
     * Обработка callback-запросов от кнопок
     * @param {Object} query - Callback query от Telegram
     */
    async handleCallbackQuery(query) {
        const data = query.data;
        const chatId = query.message.chat.id;
        const messageId = query.message.message_id;

        logger.info({ callbackData: data, chatId }, 'Received callback query');

        // Подтверждаем получение callback
        await this.bot.answerCallbackQuery(query.id);

        // Передаем обработку в command handler
        const handled = await this.commandHandler.handleCallback(data, {
            query,
            message: query.message,
            bot: this.bot,
            chatId,
            messageId,
        });

        if (!handled) {
            logger.warn({ callbackData: data }, 'Unhandled callback query');
        }
    }

    /**
     * Обработка входящего сообщения
     * @param {Object} msg - Сообщение от Telegram
     */
    async handleMessage(msg) {
        // Пропускаем служебные сообщения
        if (!msg.text && !msg.caption) {
            return;
        }

        const text = msg.text || msg.caption || '';
        
        logger.info(
            { 
                chatId: msg.chat.id, 
                userId: msg.from.id, 
                username: msg.from.username,
                text: text.substring(0, 100) 
            },
            'Received message'
        );

        // Пытаемся обработать как команду
        const handled = await this.commandHandler.handle(msg, this.bot, {
            userId: msg.from?.id,
            chatId: msg.chat.id,
            message: msg,
        });

        // Если команда не обработана и это не команда, можно добавить обработку обычных сообщений
        if (!handled && !text.startsWith('/')) {
            // Можно добавить обработку обычных сообщений как запросов к AI
            // Например, если пользователь просто пишет текст без команды
        }
    }

    /**
     * Отправка сообщения (обертка для удобства)
     */
    async sendMessage(chatId, text, options = {}) {
        return this.bot.sendMessage(chatId, text, options);
    }

    /**
     * Редактирование сообщения (обертка для удобства)
     */
    async editMessageText(text, options = {}) {
        return this.bot.editMessageText(text, options);
    }

    /**
     * Удаление сообщения (обертка для удобства)
     */
    async deleteMessage(chatId, messageId) {
        return this.bot.deleteMessage(chatId, messageId);
    }

    /**
     * Запуск бота
     */
    start() {
        logger.info('Telegram bot started');
    }

    /**
     * Остановка бота
     */
    stop() {
        this.bot.stopPolling();
        logger.info('Telegram bot stopped');
    }
}

