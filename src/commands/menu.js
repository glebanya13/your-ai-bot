import { BaseCommand } from './base-command.js';
import { createMainMenu, createModelsMenu, createImageMenu, createChatMenu } from '../utils/keyboard.js';

export class MenuCommand extends BaseCommand {
    constructor(availableModels = []) {
        super(
            'menu',
            'menu',
            'Показать главное меню',
            ['/menu']
        );
        this.availableModels = availableModels;
    }

    async execute(context) {
        const { message, bot } = context;
        
        const menuText = `📱 **Главное меню**

Выберите нужную функцию:`;

        await bot.sendMessage(message.chat.id, menuText, {
            reply_markup: createMainMenu(),
            parse_mode: 'Markdown',
        });

        return true;
    }
}

export class MenuCallbackHandler {
    constructor(aiClient, imageClient, availableModels = [], sessionService) {
        this.aiClient = aiClient;
        this.imageClient = imageClient;
        this.availableModels = availableModels;
        this.sessionService = sessionService;
    }

    /**
     * Инициализация обработчиков callback
     */
    initialize(handler) {
        // Главное меню
        handler.registerCallback('menu:main', async (context) => {
            await this.showMainMenu(context);
        });

        // Меню чата
        handler.registerCallback('menu:chat', async (context) => {
            await this.showChatMenu(context);
        });

        // Меню генерации изображений
        handler.registerCallback('menu:image', async (context) => {
            await this.showImageMenu(context);
        });

        // Меню выбора модели
        handler.registerCallback('menu:models', async (context) => {
            await this.showModelsMenu(context);
        });

        // Профиль
        handler.registerCallback('menu:profile', async (context) => {
            await this.showProfile(context);
        });

        // Помощь
        handler.registerCallback('menu:help', async (context) => {
            await this.showHelp(context);
        });

        // Выбор модели
        handler.registerCallback('model:select', async (context, data) => {
            await this.selectModel(context, data);
        });

        // Генерация изображения
        handler.registerCallback('image:generate', async (context) => {
            await this.promptImageGeneration(context);
        });

        // Начать чат
        handler.registerCallback('chat:start', async (context) => {
            await this.promptChat(context);
        });
    }

    async showMainMenu(context) {
        const { bot, chatId, messageId } = context;
        const menuText = `📱 **Главное меню**

Выберите нужную функцию:`;

        await bot.editMessageText(menuText, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: createMainMenu(),
            parse_mode: 'Markdown',
        });
    }

    async showChatMenu(context) {
        const { bot, chatId, messageId } = context;
        const text = `💬 **Чат с AI**

Используйте команду /chat для общения с AI моделями.

Доступные модели:
• DeepSeek R1
• GPT-4
• GPT-3.5 Turbo
• Claude 3.5 Sonnet
• Gemini Pro

**Примеры:**
\`/chat Привет, как дела?\`
\`/chat Объясни квантовую физику\``;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: createChatMenu(),
            parse_mode: 'Markdown',
        });
    }

    async showImageMenu(context) {
        const { bot, chatId, messageId } = context;
        const text = `🎨 **Генерация изображений**

Используйте команду /image для генерации изображений.

**Примеры:**
\`/image кот в космосе\`
\`/image красивая природа, закат, горы\`

Или нажмите кнопку ниже для быстрого доступа.`;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: createImageMenu(),
            parse_mode: 'Markdown',
        });
    }

    async showModelsMenu(context) {
        const { bot, chatId, messageId } = context;
        const currentModel = this.sessionService.getSelectedModel(chatId);

        const text = `⚙️ **Выбор модели**

Текущая модель: **${currentModel}**

Выберите модель для использования:`;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: createModelsMenu(this.availableModels, currentModel),
            parse_mode: 'Markdown',
        });
    }

    async selectModel(context, data) {
        const { bot, chatId, messageId, query } = context;
        const modelName = data.split(':').pop();
        
        this.sessionService.setSelectedModel(chatId, modelName);

        await bot.answerCallbackQuery(query.id, {
            text: `Модель ${modelName} выбрана`,
            show_alert: false,
        });

        // Обновляем меню
        await this.showModelsMenu(context);
    }

    async showProfile(context) {
        const { bot, chatId, messageId, message, query } = context;
        const session = this.sessionService.getSession(chatId);
        
        // Получаем ID пользователя из message или query
        const userId = message?.from?.id || query?.from?.id || 'N/A';
        const username = message?.from?.username || query?.from?.username || 'N/A';

        const text = `👤 **Ваш профиль**

🆔 User ID: \`${userId}\`
👤 Username: ${username ? `@${username}` : 'N/A'}
💬 Chat ID: \`${chatId}\`

📊 **Статистика:**
• Сообщений: ${session.messagesCount || 0}
• Команд: ${session.commandsCount || 0}
• Выбранная модель: ${session.selectedModel || 'deepseek-r1'}`;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: { inline_keyboard: [[{ text: '◀️ Назад в меню', callback_data: 'menu:main' }]] },
            parse_mode: 'Markdown',
        });
    }

    async showHelp(context) {
        const { bot, chatId, messageId } = context;
        const text = `📖 **Помощь**

**Основные команды:**

/start - Начать работу с ботом
/menu - Показать главное меню
/chat [вопрос] - Общение с AI
/image [описание] - Генерация изображения
/models - Список доступных моделей
/help - Эта справка

**Примеры:**

\`/chat Привет, как дела?\`
\`/image кот в космосе\`
\`/chat Объясни квантовую физику --model gpt-4\``;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: { inline_keyboard: [[{ text: '◀️ Назад в меню', callback_data: 'menu:main' }]] },
            parse_mode: 'Markdown',
        });
    }

    async promptImageGeneration(context) {
        const { bot, chatId, messageId } = context;
        const text = `🎨 **Генерация изображения**

Отправьте описание изображения командой:
\`/image ваше описание\`

**Примеры:**
\`/image кот в космосе\`
\`/image красивая природа, закат, горы\``;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: { inline_keyboard: [[{ text: '◀️ Назад в меню', callback_data: 'menu:main' }]] },
            parse_mode: 'Markdown',
        });
    }

    async promptChat(context) {
        const { bot, chatId, messageId } = context;
        const text = `💬 **Начать чат**

Отправьте ваш вопрос командой:
\`/chat ваш вопрос\`

**Примеры:**
\`/chat Привет, как дела?\`
\`/chat Объясни квантовую физику\``;

        await bot.editMessageText(text, {
            chat_id: chatId,
            message_id: messageId,
            reply_markup: { inline_keyboard: [[{ text: '◀️ Назад в меню', callback_data: 'menu:main' }]] },
            parse_mode: 'Markdown',
        });
    }

}

