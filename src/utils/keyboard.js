/**
 * Утилиты для создания клавиатур Telegram
 */

/**
 * Создает главное меню
 */
export function createMainMenu() {
    return {
        inline_keyboard: [
            [
                { text: '💬 Чат с AI', callback_data: 'menu:chat' },
                { text: '🎨 Генерация изображений', callback_data: 'menu:image' }
            ],
            [
                { text: '⚙️ Выбор модели', callback_data: 'menu:models' },
                { text: '👤 Профиль', callback_data: 'menu:profile' }
            ],
            [
                { text: '📖 Помощь', callback_data: 'menu:help' }
            ]
        ]
    };
}

/**
 * Создает меню выбора модели
 */
export function createModelsMenu(availableModels = [], currentModel = null) {
    const models = availableModels.length > 0 ? availableModels : [
        { name: 'deepseek-r1', label: 'DeepSeek R1' },
        { name: 'gpt-4', label: 'GPT-4' },
        { name: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
        { name: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
        { name: 'gemini-pro', label: 'Gemini Pro' },
    ];

    const buttons = models.map(model => [
        {
            text: `${currentModel === model.name ? '✓ ' : ''}${model.label}`,
            callback_data: `model:select:${model.name}`
        }
    ]);

    buttons.push([
        { text: '◀️ Назад в меню', callback_data: 'menu:main' }
    ]);

    return {
        inline_keyboard: buttons
    };
}

/**
 * Создает меню для генерации изображений
 */
export function createImageMenu() {
    return {
        inline_keyboard: [
            [
                { text: '🎨 Сгенерировать изображение', callback_data: 'image:generate' }
            ],
            [
                { text: '◀️ Назад в меню', callback_data: 'menu:main' }
            ]
        ]
    };
}

/**
 * Создает меню для чата
 */
export function createChatMenu() {
    return {
        inline_keyboard: [
            [
                { text: '💬 Начать чат', callback_data: 'chat:start' }
            ],
            [
                { text: '⚙️ Выбрать модель', callback_data: 'menu:models' }
            ],
            [
                { text: '◀️ Назад в меню', callback_data: 'menu:main' }
            ]
        ]
    };
}

/**
 * Создает кнопку "Назад в меню"
 */
export function createBackButton() {
    return {
        inline_keyboard: [
            [
                { text: '◀️ Назад в меню', callback_data: 'menu:main' }
            ]
        ]
    };
}




