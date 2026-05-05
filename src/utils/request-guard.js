/**
 * Защита от двойной отправки запросов
 */
export class RequestGuard {
    constructor() {
        this.activeRequests = new Map();
        this.cleanupInterval = null;
    }

    /**
     * Проверить, можно ли выполнить запрос
     * @param {string} requestId - Уникальный ID запроса
     * @param {number} cooldown - Время задержки в мс
     * @returns {boolean} true если запрос можно выполнить
     */
    canProcess(requestId, cooldown = 2000) {
        const lastRequest = this.activeRequests.get(requestId);
        const now = Date.now();

        if (!lastRequest || (now - lastRequest) > cooldown) {
            this.activeRequests.set(requestId, now);
            return true;
        }

        return false;
    }

    /**
     * Пометить запрос как обрабатываемый
     * @param {string} requestId - Уникальный ID запроса
     */
    markProcessing(requestId) {
        this.activeRequests.set(requestId, Date.now());
    }

    /**
     * Освободить запрос
     * @param {string} requestId - Уникальный ID запроса
     */
    release(requestId) {
        this.activeRequests.delete(requestId);
    }

    /**
     * Создать ID запроса
     * @param {number} chatId - ID чата
     * @param {string} type - Тип запроса
     * @param {string} identifier - Дополнительный идентификатор
     * @returns {string} Уникальный ID
     */
    createRequestId(chatId, type, identifier = '') {
        return `${chatId}:${type}:${identifier}`;
    }

    /**
     * Очистить старые записи
     */
    cleanup() {
        const now = Date.now();
        const maxAge = 60000; // 1 минута

        for (const [requestId, timestamp] of this.activeRequests.entries()) {
            if (now - timestamp > maxAge) {
                this.activeRequests.delete(requestId);
            }
        }
    }

    /**
     * Запустить автоматическую очистку
     */
    startCleanup() {
        if (this.cleanupInterval) {
            return;
        }

        this.cleanupInterval = setInterval(() => {
            this.cleanup();
        }, 30000); // Каждые 30 секунд
    }

    /**
     * Остановить автоматическую очистку
     */
    stopCleanup() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
    }
}




