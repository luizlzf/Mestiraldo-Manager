
import { PermissionFlagsBits } from 'discord.js';
import { createGuildEvent } from '../../../utils/events.js';

export default {
    name: 'eventCreate',

    async execute(interaction, client) {
        if (!interaction.guildId) {
            return interaction.reply({
                content: 'Este formulário só funciona em servidores.',
                ephemeral: true
            });
        }

        if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageEvents)) {
            return interaction.reply({
                content: 'Você não tem permissão para criar eventos.',
                ephemeral: true
            });
        }

        const title = interaction.fields.getTextInputValue('title').trim();
        const description = interaction.fields.getTextInputValue('description').trim();
        const dateInput = interaction.fields.getTextInputValue('date').trim();
        const location = interaction.fields.getTextInputValue('location').trim();

        const match = dateInput.match(
            /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/
        );

        if (!match) {
            return interaction.reply({
                content: 'Data inválida. Use AAAA-MM-DD HH:mm.',
                ephemeral: true
            });
        }

        const [, year, month, day, hour, minute] = match;

        const numbers = {
            year: Number(year),
            month: Number(month),
            day: Number(day),
            hour: Number(hour),
            minute: Number(minute)
        };

        // Valida a data sem depender do fuso horário do servidor
        const checkDate = new Date(Date.UTC(
            numbers.year,
            numbers.month - 1,
            numbers.day,
            numbers.hour,
            numbers.minute
        ));

        const isValidDate =
            checkDate.getUTCFullYear() === numbers.year &&
            checkDate.getUTCMonth() + 1 === numbers.month &&
            checkDate.getUTCDate() === numbers.day &&
            checkDate.getUTCHours() === numbers.hour &&
            checkDate.getUTCMinutes() === numbers.minute;

        if (!isValidDate) {
            return interaction.reply({
                content: 'Informe uma data válida.',
                ephemeral: true
            });
        }

        // Converte o horário de Brasília (UTC-3) para UTC
        const date = new Date(
            `${year}-${month}-${day}T${hour}:${minute}:00-03:00`
        );

        if (date.getTime() <= Date.now()) {
            return interaction.reply({
                content: 'Informe uma data futura.',
                ephemeral: true
            });
        }

        const event = await createGuildEvent(client, interaction.guildId, {
            title,
            description,
            date: date.toISOString(),
            location,
            createdBy: interaction.user.id
        });

        return interaction.reply({
            content: `🏁 Evento **${event.title}** criado com sucesso!`,
            ephemeral: true
        });
    }
};
