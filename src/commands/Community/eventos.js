
import {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits
} from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('eventos')
        .setDescription('Consulte e gerencie os eventos do servidor'),

    category: 'Community',

    async execute(interaction) {
        if (!interaction.guild) {
            return interaction.reply({
                content: 'Este comando só pode ser usado em um servidor.',
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setColor(0xD71920)
            .setTitle('🏁 Central de Eventos | PITLANE')
            .setDescription(
                'Bem-vindo à central de eventos do PITLANE!\n\n' +
                'Aqui você pode acompanhar as atividades do servidor e confirmar sua presença.\n\n' +
                '**Escolha uma opção abaixo:**'
            )
            .addFields(
                {
                    name: '🏎️ Eventos disponíveis',
                    value: 'Consulte os próximos eventos e participe.',
                    inline: true
                },
                {
                    name: '🛠️ Administração',
                    value: 'Crie, edite e gerencie eventos.',
                    inline: true
                }
            )
            .setFooter({ text: 'PITLANE • Central de Eventos' })
            .setTimestamp();

        const buttons = [
            new ButtonBuilder()
                .setCustomId('events:public')
                .setLabel('Ver eventos')
                .setEmoji('🏎️')
                .setStyle(ButtonStyle.Primary)
        ];

        const canManageEvents = interaction.memberPermissions?.has(
            PermissionFlagsBits.ManageEvents
        );

        if (canManageEvents) {
            buttons.push(
                new ButtonBuilder()
                    .setCustomId('events:admin')
                    .setLabel('Gerenciar eventos')
                    .setEmoji('🛠️')
                    .setStyle(ButtonStyle.Secondary)
            );
        }

        const row = new ActionRowBuilder().addComponents(buttons);

        await interaction.reply({
            embeds: [embed],
            components: [row]
        });
    }
};
          
