import { BaseCommand } from './base-command.js';
import { createModelsMenu } from '../utils/keyboard.js';

export class ModelsCommand extends BaseCommand {
    constructor(availableModels = []) {
        super(
            'models',
            'models',
            'Список доступных моделей',
            ['/models']
        );
        this.availableModels = availableModels;
    }

    async execute(context) {
        const { message, bot, session } = context;
        
        const models = this.availableModels.length > 0 ? this.availableModels : [
            { name: 'deepseek-r1', label: 'DeepSeek R1' },
            { name: 'gpt-4', label: 'GPT-4' },
            { name: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
            { name: 'claude-3-5-sonnet', label: 'Claude 3.5 Sonnet' },
            { name: 'gemini-pro', label: 'Gemini Pro' },
        ];

        const currentModel = session?.selectedModel || 'deepseek-r1';
        
        let modelsText = `📋 **Доступные модели**\n\n`;
        models.forEach(model => {
            const isCurrent = model.name === currentModel;
            modelsText += `${isCurrent ? '✓ ' : '• '}**${model.label}** (\`${model.name}\`)\n`;
        });

        modelsText += `\nТекущая модель: **${currentModel}**\n\n`;
        modelsText += `Используйте /menu для выбора модели через кнопки.`;

        await bot.sendMessage(message.chat.id, modelsText, {
            reply_markup: createModelsMenu(models, currentModel),
            parse_mode: 'Markdown',
            reply_to_message_id: message.message_id,
        });

        return true;
    }
}




