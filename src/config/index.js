import dotenv from 'dotenv';

dotenv.config();

export const config = {
    telegram: {
        token: process.env.TELEGRAM_BOT_TOKEN || '',
    },
    ai: {
        apiKey: process.env.AI_API_KEY || '',
        baseURL: process.env.AI_BASE_URL || 'https://api.aitunnel.ru/v1/',
        defaultModel: process.env.AI_DEFAULT_MODEL || 'deepseek-r1',
        maxTokens: parseInt(process.env.AI_MAX_TOKENS || '50000'),
    },
    bot: {
        language: process.env.BOT_LANGUAGE || 'ru',
    },
};

// Валидация конфигурации
if (!config.telegram.token) {
    throw new Error('TELEGRAM_BOT_TOKEN is required');
}

if (!config.ai.apiKey) {
    throw new Error('AI_API_KEY is required');
}

