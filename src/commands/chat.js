import { BaseCommand } from './base-command.js';
import { logger } from '../utils/logger.js';
import { MessageService } from '../services/message-service.js';
import { RequestGuard } from '../utils/request-guard.js';

export class ChatCommand extends BaseCommand {
    constructor(aiClient, sessionService, requestGuard) {
        super(
            'chat',
            'chat',
            'Общение с AI моделями',
            [
                '/chat Привет, как дела?',
                '/chat Explain quantum computing --model deepseek-r1',
            ]
        );
        this.aiClient = aiClient;
        this.sessionService = sessionService;
        this.requestGuard = requestGuard;
    }

    parseArgs(text) {
        const args = {
            prompt: '',
            model: null,
            maxTokens: null,
        };

        // Убираем команду /chat
        let content = text.replace(/^\/chat\s*/, '').trim();

        // Парсим флаги --model и --max-tokens
        const modelMatch = content.match(/--model\s+(\S+)/);
        if (modelMatch) {
            args.model = modelMatch[1];
            content = content.replace(/--model\s+\S+\s*/, '').trim();
        }

        const maxTokensMatch = content.match(/--max-tokens\s+(\d+)/);
        if (maxTokensMatch) {
            args.maxTokens = parseInt(maxTokensMatch[1]);
            content = content.replace(/--max-tokens\s+\d+\s*/, '').trim();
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
                '❌ Пожалуйста, укажите ваш вопрос после команды /chat\n\nПример: /chat Привет, как дела?',
                { reply_to_message_id: message.message_id }
            );
            return true;
        }

        // Защита от двойной отправки
        const requestId = this.requestGuard.createRequestId(
            message.chat.id,
            'chat',
            args.prompt.substring(0, 50)
        );

        if (!this.requestGuard.canProcess(requestId, 3000)) {
            const msgService = new MessageService(bot);
            await msgService.sendMessage(
                message.chat.id,
                '⏳ Ваш предыдущий запрос еще обрабатывается. Пожалуйста, подождите...',
                { reply_to_message_id: message.message_id }
            );
            return true;
        }

        try {
            // Используем выбранную модель пользователя, если не указана явно
            const model = args.model || this.sessionService.getSelectedModel(message.chat.id);

            // Обновляем статистику
            this.sessionService.incrementMessages(message.chat.id);
            this.sessionService.incrementCommands(message.chat.id);

            const msgService = new MessageService(bot);

            // Отправляем сообщение "Думаю..."
            const thinkingMsg = await msgService.sendLoadingMessage(
                message.chat.id,
                '💬 Думаю...',
                { reply_to_message_id: message.message_id }
            );

            try {
                const response = await this.aiClient.chat(args.prompt, {
                    model: model,
                    maxTokens: args.maxTokens,
                });

                // Редактируем сообщение с ответом
                await msgService.editMessage(
                    message.chat.id,
                    thinkingMsg.message_id,
                    response
                );
            } catch (error) {
                // Удаляем сообщение "Думаю..."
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

