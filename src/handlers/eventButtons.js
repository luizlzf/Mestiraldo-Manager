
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
    leaveGuildEvent,
    updateGuildEvent,
    cancelGuildEvent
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
                `👥 ${(event.participants || []).length} participante(s)\n` +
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

function createEventModal(event = null) {
    const editing = Boolean(event);

    const modal = new ModalBuilder()
        .setCustomId(
            editing
                ? `eventEdit:submit:${event.id}`
                : 'eventCreate:submit'
        )
        .setTitle(editing ? 'Editar evento' : 'Criar evento');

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

    if (editing) {
        const parsedDate = new Date(event.date);

        title.setValue(event.title || '');
        description.setValue(event.description || '');
        location.setValue(event.location || '');

        if (!Number.isNaN(parsedDate.getTime())) {
            const parts = new Intl.DateTimeFormat('en-CA', {
                timeZone: 'America/Sao_Paulo',
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit',
                hourCycle: 'h23'
            }).formatToParts(parsedDate);

            const values = Object.fromEntries(
                parts.map(part => [part.type, part.value])
            );

            date.setValue(
                `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}`
            );
        }
    }

    modal.addComponents(
        new ActionRowBuilder().addComponents(title),
        new ActionRowBuilder().addComponents(description),
        new ActionRowBuilder().addComponents(date),
        new ActionRowBuilder().addComponents(location)
    );

    return modal;
}

async function showAdminEvents(interaction, client) {
    const events = await getGuildEvents(client, interaction.guildId);

    const active = events
        .filter(event => event.status === 'scheduled')
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 4);

    const embed = new EmbedBuilder()
        .setColor(0xD71920)
        .setTitle('🛠️ Administração de eventos')
        .setDescription(
            active.length
                ? active.map((event, index) =>
                    `**${index + 1}. ${event.title}**\n` +
                    `📅 ${formatDate(event.date)}\n` +
                    `👥 ${(event.participants || []).length} participante(s)`
                ).join('\n\n')
                : 'Não há eventos ativos no momento.'
        )
        .setFooter({ text: 'PITLANE • Administração' });

    const rows = [
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId('events:create')
                .setLabel('Criar evento')
                .setEmoji('➕')
                .setStyle(ButtonStyle.Success)
        )
    ];

    for (const event of active) {
        rows.push(
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`events:edit:${event.id}`)
                    .setLabel(`Editar ${event.title}`.slice(0, 80))
                    .setEmoji('✏️')
                    .setStyle(ButtonStyle.Primary),

                new ButtonBuilder()
                    .setCustomId(`events:cancel:${event.id}`)
                    .setLabel('Cancelar')
                    .setEmoji('🗑️')
                    .setStyle(ButtonStyle.Danger)
            )
        );
    }

    return interaction.reply({
        embeds: [embed],
        components: rows,
        ephemeral: true
    });
}

export async function handleEventButton(interaction, client, args = []) {
    const action = args[0];

    if (!interaction.guildId) {
        return interaction.reply({
            content: 'Este botão só funciona dentro de um servidor.',
            ephemeral: true
        });
    }

    if (action === 'public') {
        return showPublicEvents(interaction, client);
    }

    if (action === 'admin') {
        if (!canManageEvents(interaction)) {
            return interaction.reply({
                content: 'Você não tem permissão para administrar eventos.',
                ephemeral: true
            });
        }

        return showAdminEvents(interaction, client);
    }

    if (['create', 'edit', 'cancel'].includes(action) &&
        !canManageEvents(interaction)) {
        return interaction.reply({
            content: 'Você não tem permissão para administrar eventos.',
            ephemeral: true
        });
    }

    if (action === 'create') {
        return interaction.showModal(createEventModal());
    }

    const eventId = args[1];

    if (action === 'edit' || action === 'cancel') {
        const events = await getGuildEvents(client, interaction.guildId);
        const event = events.find(item => item.id === eventId);

        if (!event || event.status !== 'scheduled') {
            return interaction.reply({
                content: 'Esse evento não foi encontrado ou não está mais ativo.',
                ephemeral: true
            });
        }

        if (action === 'edit') {
            return interaction.showModal(createEventModal(event));
        }

        await cancelGuildEvent(client, interaction.guildId, eventId);

        return interaction.reply({
            content: `🗑️ O evento **${event.title}** foi cancelado.`,
            ephemeral: true
        });
    }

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
