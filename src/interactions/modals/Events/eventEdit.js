
import { PermissionFlagsBits } from 'discord.js';

import {
    getGuildEvent,
    updateGuildEvent
} from '../../../utils/events.js';

function parseBrazilDate(input) {
    const match = input.match(
        /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/
    );

    if (!match) return null;

    const [, year, month, day, hour, minute] = match;

    const values = {
        year: Number(year),
        month: Number(month),
        day: Number(day),
        hour: Number(hour),
        minute: Number(minute)
    };

    const check = new Date(Date.UTC(
        values.year,
        values.month - 1,
        values.day,
        values.hour,
        values.minute
    ));

    const valid =
        check.getUTCFullYear() === values.year &&
        check.getUTCMonth() + 1 === values.month &&
        check.getUTCDate() === values.day &&
        check.getUTCHours() === values.hour &&
        check.getUTCMinutes() === values.minute;

    if (!valid) return null;

    const date = new Date(
        `${year}-${month}-${day}T${hour}:${minute}:00-03:00`
    );

    if (date.getTime() <= Date.now()) return null;

    return date.toISOString();
}

export default {
    name: 'eventEdit',

    async execute(interaction, client, args = []) {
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
                content: 'Você não tem permissão para editar eventos.',
                ephemeral: true
            });
        }

        const eventId = args[1];

        if (!eventId) {
            return interaction.reply({
                content: 'Não foi possível identificar o evento.',
                ephemeral: true
            });
        }

        const event = await getGuildEvent(
            client,
            interaction.guildId,
            eventId
        );

        if (!event || event.status !== 'scheduled') {
            return interaction.reply({
                content: 'Esse evento não foi encontrado ou não está mais ativo.',
                ephemeral: true
            });
        }

        const title = interaction.fields
            .getTextInputValue('title')
            .trim();

        const description = interaction.fields
            .getTextInputValue('description')
            .trim();

        const dateInput = interaction.fields
            .getTextInputValue('date')
            .trim();

        const location = interaction.fields
            .getTextInputValue('location')
            .trim();

        const date = parseBrazilDate(dateInput);

        if (!date) {
            return interaction.reply({
                content: 'Data inválida ou passada. Use AAAA-MM-DD HH:mm e informe uma data futura.',
                ephemeral: true
            });
        }

        if (!title || !description) {
            return interaction.reply({
                content: 'Preencha o nome e a descrição do evento.',
                ephemeral: true
            });
        }

        const updated = await updateGuildEvent(
            client,
            interaction.guildId,
            eventId,
            {
                title,
                description,
                date,
                location
            }
        );

        if (!updated) {
            return interaction.reply({
                content: 'Não foi possível atualizar o evento.',
                ephemeral: true
            });
        }

        return interaction.reply({
            content: `✏️ O evento **${title}** foi atualizado com sucesso!`,
            ephemeral: true
        });
    }
};
