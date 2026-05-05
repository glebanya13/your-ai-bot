import { BaseCommand } from './base-command.js';
import { createMainMenu } from '../utils/keyboard.js';

export class StartCommand extends BaseCommand {
    constructor() {
        super(
            'start',
            'start',
            'Начать работу с ботом',
            ['/start']
        );
    }

    async execute(context) {
        const { message, bot } = context;
        
        const welcomeText = `👋 **Добро пожаловать!**

Я AI-бот, который поможет вам:
• 💬 Общаться с различными AI моделями
• 🎨 Генерировать изображения
• ⚙️ Выбирать модели для работы

Используйте меню ниже или команды:
\`/chat [вопрос]\` - Общение с AI
\`/image [описание]\` - Генерация изображения
\`/menu\` - Главное меню`;

        await bot.sendMessage(message.chat.id, welcomeText, {
            reply_markup: createMainMenu(),
            parse_mode: 'Markdown',
            reply_to_message_id: message.message_id,
        });

        return true;
    }
}

