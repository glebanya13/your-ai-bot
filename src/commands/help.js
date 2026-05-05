import { BaseCommand } from './base-command.js';

export class HelpCommand extends BaseCommand {
    constructor(commands) {
        super(
            'help',
            'help',
            'Показать справку',
            ['/help']
        );
        this.commands = commands;
    }

    async execute(context) {
        const { message, bot } = context;
        
        let helpText = '📖 Справка по командам:\n\n';
        
        for (const cmd of this.commands) {
            if (cmd.name === 'help') continue;
            
            helpText += `/${cmd.command} - ${cmd.description}\n`;
            
            if (cmd.examples && cmd.examples.length > 0) {
                helpText += `   Примеры: ${cmd.examples.join(', ')}\n`;
            }
            
            helpText += '\n';
        }

        await bot.sendMessage(message.chat.id, helpText, {
            reply_to_message_id: message.message_id,
        });

        return true;
    }
}

