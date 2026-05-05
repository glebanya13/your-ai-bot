/**
 * Сервис для управления сессиями пользователей
 */
export class SessionService {
    constructor() {
        this.sessions = new Map();
        this.processingRequests = new Map(); // Защита от двойной отправки
    }

    /**
     * Получить или создать сессию пользователя
     * @param {number} chatId - ID чата
     * @returns {Object} Сессия пользователя
     */
    getSession(chatId) {
        if (!this.sessions.has(chatId)) {
            this.sessions.set(chatId, {
                messagesCount: 0,
                commandsCount: 0,
                selectedModel: 'deepseek-r1',
                lastActivity: Date.now(),
            });
        }
        return this.sessions.get(chatId);
    }

    /**
     * Обновить статистику сообщений
     * @param {number} chatId - ID чата
     */
    incrementMessages(chatId) {
        const session = this.getSession(chatId);
        session.messagesCount = (session.messagesCount || 0) + 1;
        session.lastActivity = Date.now();
    }

    /**
     * Обновить статистику команд
     * @param {number} chatId - ID чата
     */
    incrementCommands(chatId) {
        const session = this.getSession(chatId);
        session.commandsCount = (session.commandsCount || 0) + 1;
        session.lastActivity = Date.now();
    }

    /**
     * Установить выбранную модель
     * @param {number} chatId - ID чата
     * @param {string} model - Название модели
     */
    setSelectedModel(chatId, model) {
        const session = this.getSession(chatId);
        session.selectedModel = model;
        session.lastActivity = Date.now();
    }

    /**
     * Получить выбранную модель
     * @param {number} chatId - ID чата
     * @returns {string} Название модели
     */
    getSelectedModel(chatId) {
        const session = this.getSession(chatId);
        return session.selectedModel || 'deepseek-r1';
    }

    /**
     * Проверить, обрабатывается ли запрос
     * @param {string} requestId - Уникальный ID запроса
     * @returns {boolean} true если запрос уже обрабатывается
     */
    isProcessing(requestId) {
        return this.processingRequests.has(requestId);
    }

    /**
     * Пометить запрос как обрабатываемый
     * @param {string} requestId - Уникальный ID запроса
     */
    setProcessing(requestId) {
        this.processingRequests.set(requestId, Date.now());
    }

    /**
     * Снять пометку обработки запроса
     * @param {string} requestId - Уникальный ID запроса
     */
    clearProcessing(requestId) {
        this.processingRequests.delete(requestId);
    }

    /**
     * Создать уникальный ID запроса
     * @param {number} chatId - ID чата
     * @param {string} type - Тип запроса
     * @returns {string} Уникальный ID
     */
    createRequestId(chatId, type) {
        return `${chatId}:${type}:${Date.now()}`;
    }

    /**
     * Очистить старые сессии (опционально)
     * @param {number} maxAge - Максимальный возраст сессии в мс
     */
    cleanup(maxAge = 24 * 60 * 60 * 1000) {
        const now = Date.now();
        for (const [chatId, session] of this.sessions.entries()) {
            if (now - session.lastActivity > maxAge) {
                this.sessions.delete(chatId);
            }
        }
    }
}




