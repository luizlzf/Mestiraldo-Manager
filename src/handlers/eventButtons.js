
import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle
} from 'discord.js';

import {
    getGuildEvents,
    joinGuildEvent,
    leaveGuildEvent
} from '../utils/events.js';

function canManageEvents(interaction) {
    return interaction.memberPermissions?.has(
        PermissionFlagsBits.ManageEvents
    ) ?? false;
}

function formatDate(date) {
    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) {
        return 'Data não definida';
    }

    return parsed.toLocaleString('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'America/Sao_Paulo'
    });
}

async function showPublicEvents(interaction, client) {
    const events = await getGuildEvents(client, interaction.guildId);

    const scheduled = events
        .filter(event => event.status === 'scheduled')
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 5);

    if (scheduled.length === 0) {
        return interaction.reply({
            content: '🏁 Não há eventos programados no momento.',
            ephemeral: true
        });
    }

    const embed = new EmbedBuilder()
        .setColor(0xD71920)
        .setTitle('🏎️ Eventos disponíveis')
        .setDescription(
            scheduled.map((event, index) =>
                `**${index + 1}. ${event.title}**\n` +
                `📅 ${formatDate(event.date)}\n` +
                `📍 ${event.location || 'Local não definido'}\n` +
                `👥 ${event.participants.length} participante(s)\n` +
                `${event.description || 'Sem descrição.'}`
            ).join('\n\n')
        )
        .setFooter({ text: 'PITLANE • Eventos' });

    const rows = scheduled.map(event =>
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`events:join:${event.id}`)
                .setLabel('Participar')
                .setEmoji('🏁')
                .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
                .setCustomId(`events:leave:${event.id}`)
                .setLabel('Sair')
                .setEmoji('↩️')
                .setStyle(ButtonStyle.Secondary)
        )
    );

    return interaction.reply({
        embeds: [embed],
        components: rows,
        ephemeral: true
    });
}

function createEventModal() {
    const modal = new ModalBuilder()
        .setCustomId('eventCreate:submit')
        .setTitle('Criar evento');

    const title = new TextInputBuilder()
        .setCustomId('title')
        .setLabel('Nome do evento')
        .setStyle(TextInputStyle.Short)
        .setMaxLength(100)
        .setRequired(true);

    const description = new TextInputBuilder()
        .setCustomId('description')
        .setLabel('Descrição')
        .setStyle(TextInputStyle.Paragraph)
        .setMaxLength(1000)
        .setRequired(true);

    const date = new TextInputBuilder()
        .setCustomId('date')
        .setLabel('Data e hora (AAAA-MM-DD HH:mm)')
        .setPlaceholder('2026-12-20 19:30')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

    const location = new TextInputBuilder()
        .setCustomId('location')
        .setLabel('Local do evento')
        .setStyle(TextInputStyle.Short)
        .setMaxLength(100)
        .setRequired(false);

    modal.addComponents(
        new ActionRowBuilder().addComponents(title),
        new ActionRowBuilder().addComponents(description),
        new ActionRowBuilder().addComponents(date),
        new ActionRowBuilder().addComponents(location)
    );

    return modal;
}

export async function handleEventButton(interaction, client, args = []) {
    const action = args[0];

    if (!interaction.guildId) {
        return interaction.reply({
            content: 'Este botão só funciona dentro de um servidor.',
            ephemeral: true
        });
    }

    // Painel público
    if (action === 'public') {
        return showPublicEvents(interaction, client);
    }

    // Administração
    if (action === 'admin') {
        if (!canManageEvents(interaction)) {
            return interaction.reply({
                content: 'Você não tem permissão para administrar eventos.',
                ephemeral: true
            });
        }

        return interaction.showModal(createEventModal());
    }

    const eventId = args[1];

    if (!eventId) {
        return interaction.reply({
            content: 'Não foi possível identificar esse evento.',
            ephemeral: true
        });
    }

    // Participar
    if (action === 'join') {
        const result = await joinGuildEvent(
            client,
            interaction.guildId,
            eventId,
            interaction.user.id
        );

        const messages = {
            unavailable: 'Esse evento não está disponível para inscrições.',
            already_joined: 'Você já está participando desse evento.'
        };

        return interaction.reply({
            content: result.success
                ? `🏁 Você confirmou presença em **${result.event.title}**!`
                : messages[result.reason] || 'Não foi possível confirmar sua participação.',
            ephemeral: true
        });
    }

    // Cancelar própria participação
    if (action === 'leave') {
        const result = await leaveGuildEvent(
            client,
            interaction.guildId,
            eventId,
            interaction.user.id
        );

        const messages = {
            not_found: 'Esse evento não foi encontrado.',
            not_joined: 'Você não está inscrito nesse evento.'
        };

        return interaction.reply({
            content: result.success
                ? `Sua participação em **${result.event.title}** foi cancelada.`
                : messages[result.reason] || 'Não foi possível cancelar sua participação.',
            ephemeral: true
        });
    }

    return interaction.reply({
        content: 'Ação não reconhecida.',
        ephemeral: true
    });
}
