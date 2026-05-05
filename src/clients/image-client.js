import OpenAI from 'openai';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

export class ImageClient {
    constructor() {
        this.client = new OpenAI({
            apiKey: config.ai.apiKey,
            baseURL: config.ai.baseURL,
        });
    }

    /**
     * Генерация изображения через DALL-E
     * @param {string} prompt - Описание изображения
     * @param {Object} options - Дополнительные опции
     * @param {string} options.model - Модель (dall-e-2, dall-e-3)
     * @param {string} options.size - Размер (256x256, 512x512, 1024x1024 для dall-e-2, 1024x1024, 1792x1024, 1024x1792 для dall-e-3)
     * @param {number} options.n - Количество изображений (1 для dall-e-3)
     * @returns {Promise<string>} URL изображения
     */
    async generate(prompt, options = {}) {
        try {
            const model = options.model || 'dall-e-3';
            const size = options.size || '1024x1024';
            const n = model === 'dall-e-3' ? 1 : (options.n || 1);

            logger.info({ model, prompt, size }, 'Generating image');

            const response = await this.client.images.generate({
                model: model,
                prompt: prompt,
                n: n,
                size: size,
                quality: options.quality || 'standard',
                style: options.style || 'vivid',
            });

            const imageUrl = response.data[0]?.url;
            
            if (!imageUrl) {
                throw new Error('Не удалось получить изображение');
            }

            logger.info({ imageUrl }, 'Image generated successfully');
            
            return imageUrl;
        } catch (error) {
            logger.error({ error: error.message, stack: error.stack }, 'Image generation failed');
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
        
        if (errorMessage.includes('429') || errorMessage.includes('rate_limit')) {
            return new Error('🚨 Ошибка: Превышен лимит запросов. Подождите и попробуйте снова.');
        }
        
        if (errorMessage.includes('content_policy_violation') || errorMessage.includes('safety')) {
            return new Error('🚨 Ошибка: Запрос нарушает политику безопасности. Попробуйте другой промпт.');
        }
        
        return new Error(`🚨 Ошибка: ${errorMessage.substring(0, 500)}`);
    }
}




