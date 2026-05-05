import { BaseCommand } from './base-command.js';
import { logger } from '../utils/logger.js';
import { MessageService } from '../services/message-service.js';
import { RequestGuard } from '../utils/request-guard.js';

export class ImageCommand extends BaseCommand {
    constructor(imageClient, sessionService, requestGuard) {
        super(
            'image',
            'image',
            'Генерация изображений',
            [
                '/image кот в космосе',
                '/image красивая природа --model dall-e-3',
            ]
        );
        this.imageClient = imageClient;
        this.sessionService = sessionService;
        this.requestGuard = requestGuard;
    }

    parseArgs(text) {
        const args = {
            prompt: '',
            model: null,
            size: null,
        };

        // Убираем команду /image
        let content = text.replace(/^\/image\s*/, '').trim();

        // Парсим флаги --model и --size
        const modelMatch = content.match(/--model\s+(\S+)/);
        if (modelMatch) {
            args.model = modelMatch[1];
            content = content.replace(/--model\s+\S+\s*/, '').trim();
        }

        const sizeMatch = content.match(/--size\s+(\S+)/);
        if (sizeMatch) {
            args.size = sizeMatch[1];
            content = content.replace(/--size\s+\S+\s*/, '').trim();
        }

        args.prompt = content;
        return args;
    }

    async execute(context) {
        const { message, bot } = context;
        
        const args = this.parseArgs(message.text || '');
        
        if (!args.prompt) {
            const msgService = new MessageService(bot);
            await msgService.sendMessage(
                message.chat.id,
                '❌ Пожалуйста, укажите описание изображения после команды /image\n\nПример: /image кот в космосе',
                { reply_to_message_id: message.message_id }
            );
            return true;
        }

        // Защита от двойной отправки
        const requestId = this.requestGuard.createRequestId(
            message.chat.id,
            'image',
            args.prompt.substring(0, 50)
        );

        if (!this.requestGuard.canProcess(requestId, 5000)) {
            const msgService = new MessageService(bot);
            await msgService.sendMessage(
                message.chat.id,
                '⏳ Ваш предыдущий запрос еще обрабатывается. Пожалуйста, подождите...',
                { reply_to_message_id: message.message_id }
            );
            return true;
        }

        try {
            // Обновляем статистику
            this.sessionService.incrementCommands(message.chat.id);

            const msgService = new MessageService(bot);

            // Отправляем сообщение "Генерирую..."
            const thinkingMsg = await msgService.sendLoadingMessage(
                message.chat.id,
                '🎨 Генерирую изображение...',
                { reply_to_message_id: message.message_id }
            );

            try {
                const imageUrl = await this.imageClient.generate(args.prompt, {
                    model: args.model,
                    size: args.size,
                });

                // Удаляем сообщение "Генерирую..."
                await msgService.deleteMessage(message.chat.id, thinkingMsg.message_id);

                // Отправляем изображение
                await msgService.sendPhoto(message.chat.id, imageUrl, {
                    caption: `🎨 ${args.prompt}`,
                    reply_to_message_id: message.message_id,
                });
            } catch (error) {
                // Удаляем сообщение "Генерирую..."
                await msgService.deleteMessage(message.chat.id, thinkingMsg.message_id);

                // Отправляем ошибку
                await msgService.sendMessage(
                    message.chat.id,
                    error.message || 'Произошла неизвестная ошибка',
                    { reply_to_message_id: message.message_id }
                );
            }
        } finally {
            // Освобождаем запрос
            this.requestGuard.release(requestId);
        }

        return true;
    }
}

