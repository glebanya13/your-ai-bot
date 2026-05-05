import { logger } from '../utils/logger.js';

/**
 * Базовый класс для команд
 */
export class BaseCommand {
    constructor(command, name, description, examples = []) {
        this.command = command;
        this.name = name;
        this.description = description;
        this.examples = examples;
    }

    /**
     * Выполнение команды
     * @param {Object} context - Контекст выполнения
     * @param {Object} context.message - Сообщение от пользователя
     * @param {Object} context.bot - Экземпляр бота
     * @param {Object} context.session - Сессия пользователя
     * @returns {Promise<boolean>} Успешность выполнения
     */
    async execute(context) {
        logger.info({ command: this.command, chatId: context.message.chat.id }, 'Executing command');
        return false;
    }

    /**
     * Парсинг аргументов команды
     * @param {string} text - Текст команды
     * @returns {Object} Распарсенные аргументы
     */
    parseArgs(text) {
        return {};
    }
}

