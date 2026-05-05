import { logger } from '../utils/logger.js';

/**
 * Сервис для работы с сообщениями Telegram
 */
export class MessageService {
    constructor(bot) {
        this.bot = bot;
        this.MAX_MESSAGE_LENGTH = 4096; // Лимит Telegram
    }

    /**
     * Отправить сообщение с обработкой ошибок
     * @param {number} chatId - ID чата
     * @param {string} text - Текст сообщения
     * @param {Object} options - Дополнительные опции
     * @returns {Promise<Object>} Отправленное сообщение
     */
    async sendMessage(chatId, text, options = {}) {
        try {
            // Разбиваем длинные сообщения на части
            if (text.length > this.MAX_MESSAGE_LENGTH) {
                return await this.sendLongMessage(chatId, text, options);
            }

            return await this.bot.sendMessage(chatId, text, {
                parse_mode: 'Markdown',
                ...options,
            });
        } catch (error) {
            logger.error({ error: error.message, chatId }, 'Failed to send message');
            // Пробуем отправить без Markdown, если была ошибка форматирования
            try {
                return await this.bot.sendMessage(chatId, text, {
                    ...options,
                    parse_mode: undefined,
                });
            } catch (e) {
                logger.error({ error: e.message }, 'Failed to send message without markdown');
                throw e;
            }
        }
    }

    /**
     * Отправить длинное сообщение по частям
     * @param {number} chatId - ID чата
     * @param {string} text - Текст сообщения
     * @param {Object} options - Дополнительные опции
     * @returns {Promise<Object>} Последнее отправленное сообщение
     */
    async sendLongMessage(chatId, text, options = {}) {
        const parts = this.splitMessage(text);
        let lastMessage = null;

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            const partOptions = i === 0 ? options : { ...options, reply_to_message_id: undefined };
            
            lastMessage = await this.bot.sendMessage(chatId, part, {
                parse_mode: 'Markdown',
                ...partOptions,
            });

            // Небольшая задержка между частями
            if (i < parts.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100));
            }
        }

        return lastMessage;
    }

    /**
     * Разбить сообщение на части
     * @param {string} text - Текст сообщения
     * @returns {Array<string>} Массив частей сообщения
     */
    splitMessage(text) {
        const parts = [];
        const maxLength = this.MAX_MESSAGE_LENGTH - 100; // Запас для форматирования

        // Пытаемся разбить по абзацам
        const paragraphs = text.split('\n\n');
        let currentPart = '';

        for (const paragraph of paragraphs) {
            if (currentPart.length + paragraph.length + 2 <= maxLength) {
                currentPart += (currentPart ? '\n\n' : '') + paragraph;
            } else {
                if (currentPart) {
                    parts.push(currentPart);
                }
                // Если абзац сам по себе длинный, разбиваем по предложениям
                if (paragraph.length > maxLength) {
                    const sentences = paragraph.split(/(?<=[.!?])\s+/);
                    let sentencePart = '';
                    for (const sentence of sentences) {
                        if (sentencePart.length + sentence.length + 1 <= maxLength) {
                            sentencePart += (sentencePart ? ' ' : '') + sentence;
                        } else {
                            if (sentencePart) parts.push(sentencePart);
                            sentencePart = sentence;
                        }
                    }
                    currentPart = sentencePart;
                } else {
                    currentPart = paragraph;
                }
            }
        }

        if (currentPart) {
            parts.push(currentPart);
        }

        return parts.length > 0 ? parts : [text];
    }

    /**
     * Редактировать сообщение
     * @param {number} chatId - ID чата
     * @param {number} messageId - ID сообщения
     * @param {string} text - Новый текст
     * @param {Object} options - Дополнительные опции
     * @returns {Promise<Object>} Отредактированное сообщение
     */
    async editMessage(chatId, messageId, text, options = {}) {
        try {
            if (text.length > this.MAX_MESSAGE_LENGTH) {
                // Если сообщение слишком длинное, удаляем старое и отправляем новое
                try {
                    await this.bot.deleteMessage(chatId, messageId);
                } catch (e) {
                    // Игнорируем ошибку удаления
                }
                return await this.sendMessage(chatId, text, options);
            }

            return await this.bot.editMessageText(text, {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                ...options,
            });
        } catch (error) {
            logger.error({ error: error.message }, 'Failed to edit message');
            // Пробуем без Markdown
            try {
                return await this.bot.editMessageText(text, {
                    chat_id: chatId,
                    message_id: messageId,
                    ...options,
                    parse_mode: undefined,
                });
            } catch (e) {
                logger.error({ error: e.message }, 'Failed to edit message without markdown');
                throw e;
            }
        }
    }

    /**
     * Отправить сообщение с индикатором загрузки
     * @param {number} chatId - ID чата
     * @param {string} loadingText - Текст загрузки
     * @param {Object} options - Дополнительные опции
     * @returns {Promise<Object>} Сообщение с индикатором
     */
    async sendLoadingMessage(chatId, loadingText, options = {}) {
        return await this.sendMessage(chatId, loadingText, options);
    }

    /**
     * Удалить сообщение безопасно
     * @param {number} chatId - ID чата
     * @param {number} messageId - ID сообщения
     */
    async deleteMessage(chatId, messageId) {
        try {
            await this.bot.deleteMessage(chatId, messageId);
        } catch (error) {
            // Игнорируем ошибки удаления (сообщение может быть уже удалено)
            logger.debug({ error: error.message }, 'Failed to delete message (ignored)');
        }
    }

    /**
     * Отправить фото
     * @param {number} chatId - ID чата
     * @param {string} photoUrl - URL фото
     * @param {Object} options - Дополнительные опции
     * @returns {Promise<Object>} Отправленное сообщение
     */
    async sendPhoto(chatId, photoUrl, options = {}) {
        try {
            return await this.bot.sendPhoto(chatId, photoUrl, {
                parse_mode: 'Markdown',
                ...options,
            });
        } catch (error) {
            logger.error({ error: error.message }, 'Failed to send photo');
            throw error;
        }
    }
}




