
import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    PermissionFlagsBits
} from 'discord.js';

function getSaoPauloYear() {
    return Number(
        new Intl.DateTimeFormat('en', {
            year: 'numeric',
            timeZone: 'America/Sao_Paulo'
        }).format(new Date())
    );
}

export default {
    name: 'eventCreate',

    async execute(interaction, client) {
        if (!interaction.guildId) {
            return interaction.reply({
                content: 'Este formulário só funciona em servidores.',
                ephemeral: true
            });
        }

        if (!interaction.memberPermissions?.has(
            PermissionFlagsBits.ManageEvents
        )) {
            return interaction.reply({
                content: 'Você não tem permissão para criar eventos.',
                ephemeral: true
            });
        }

        const title = interaction.fields
            .getTextInputValue('title').trim();

        const description = interaction.fields
            .getTextInputValue('description').trim();

        const location = interaction.fields
            .getTextInputValue('location').trim();

        if (!title || !description) {
            return interaction.reply({
                content: 'Preencha o nome e a descrição do evento.',
                ephemeral: true
            });
        }

        // Armazena temporariamente os dados do evento
        client.eventDrafts ??= new Map();

        const draftId = `${interaction.guildId}:${interaction.user.id}`;

        client.eventDrafts.set(draftId, {
            title,
            description,
            location,
            createdBy: interaction.user.id,
            guildId: interaction.guildId
        });

        const currentYear = getSaoPauloYear();

        const yearButtons = [
            new ActionRowBuilder().addComponents(
                ...Array.from({ length: 3 }, (_, index) =>
                    new ButtonBuilder()
                        .setCustomId(
                            `events:year:${currentYear + index}`
                        )
                        .setLabel(String(currentYear + index))
                        .setStyle(ButtonStyle.Primary)
                )
            ),
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId('events:cancel')
                    .setLabel('Cancelar')
                    .setEmoji('❌')
                    .setStyle(ButtonStyle.Danger)
            )
        ];

        const embed = new EmbedBuilder()
            .setColor(0xD71920)
            .setTitle('🏁 Criar evento')
            .setDescription(
                `**Evento:** ${title}\n\n` +
                `**Descrição:** ${description}\n\n` +
                `**Local:** ${location || 'Não definido'}\n\n` +
                '📅 **Primeiro, escolha o ano do evento:**'
            )
            .setFooter({
                text: 'PITLANE • Configuração de evento'
            });

        return interaction.reply({
            embeds: [embed],
            components: yearButtons,
            ephemeral: true
        });
    }
};
