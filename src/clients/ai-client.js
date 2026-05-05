import OpenAI from 'openai';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

export class AIClient {
    constructor() {
        this.client = new OpenAI({
            apiKey: config.ai.apiKey,
            baseURL: config.ai.baseURL,
        });
        this.defaultModel = config.ai.defaultModel;
        this.maxTokens = config.ai.maxTokens;
    }

    /**
     * Генерация ответа от AI
     * @param {string} prompt - Текст запроса
     * @param {Object} options - Дополнительные опции
     * @param {string} options.model - Модель для использования
     * @param {number} options.maxTokens - Максимальное количество токенов
     * @returns {Promise<string>} Ответ от AI
     */
    async chat(prompt, options = {}) {
        try {
            const model = options.model || this.defaultModel;
            const maxTokens = options.maxTokens || this.maxTokens;

            logger.info({ model, promptLength: prompt.length }, 'Sending request to AI');

            const chatResult = await this.client.chat.completions.create({
                messages: [{ role: 'user', content: prompt }],
                model: model,
                max_tokens: maxTokens,
            });

            const response = chatResult.choices[0]?.message?.content || 'Нет ответа от AI';
            
            logger.info({ model, responseLength: response.length }, 'Received response from AI');
            
            return response;
        } catch (error) {
            logger.error({ error: error.message, stack: error.stack }, 'AI request failed');
            throw this.handleError(error);
        }
    }

    /**
     * Обработка ошибок от API
     * @param {Error} error - Ошибка
     * @returns {Error} Обработанная ошибка
     */
    handleError(error) {
        const errorMessage = error.message || String(error);
        
        if (errorMessage.includes('401') || errorMessage.includes('unauthorized')) {
            return new Error('🚨 Ошибка: Неверный API ключ или ключ не настроен.');
        }
        
        if (errorMessage.includes('429') || errorMessage.includes('rate_limit') || errorMessage.includes('quota')) {
            return new Error('🚨 Ошибка: Превышен лимит запросов. Подождите 30-60 секунд и попробуйте снова.');
        }
        
        if (errorMessage.includes('403') || errorMessage.includes('unsupported_country')) {
            return new Error('🚨 Ошибка: Ваш регион не поддерживается этим сервисом.');
        }
        
        if (errorMessage.includes('404')) {
            return new Error('🚨 Ошибка: Модель не найдена или недоступна.');
        }
        
        return new Error(`🚨 Ошибка: ${errorMessage.substring(0, 500)}`);
    }
}

