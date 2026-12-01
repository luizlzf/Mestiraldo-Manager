
import {
  PermissionsBitField,
  ChannelType,
  MessageFlags,
} from 'discord.js';

import { setLogChannel } from '../../../services/loggingService.js';
import { successEmbed } from '../../../utils/embeds.js';
import { InteractionHelper } from '../../../utils/interactionHelper.js';
import { logger } from '../../../utils/logger.js';
import {
  replyUserError,
  ErrorTypes,
} from '../../../utils/errorHandler.js';

const DESTINATION_LABELS = {
  audit: 'Audit Log',
  applications: 'Applications',
  reports: 'Reports',
};

export default {
  prefixOnly: false,

  async execute(interaction, config, client) {
    try {
      // Verificar permissão do usuário
      if (
        !interaction.memberPermissions?.has(
          PermissionsBitField.Flags.ManageGuild,
        )
      ) {
        return await replyUserError(interaction, {
          type: ErrorTypes.PERMISSION,
          message:
            'You need **Manage Server** permissions to configure logging channels.',
        });
      }

      // Responder à interação antes de executar operações
      const deferred = await InteractionHelper.safeDefer(interaction, {
        flags: MessageFlags.Ephemeral,
      });

      if (!deferred) return;

      const destination = interaction.options.getString('destination');
      const channel = interaction.options.getChannel('channel');
      const disable = interaction.options.getBoolean('disable') ?? false;

      // Validar destino
      if (!DESTINATION_LABELS[destination]) {
        return await replyUserError(interaction, {
          type: ErrorTypes.VALIDATION,
          message: 'Please select a valid log destination.',
        });
      }

      // Remover canal configurado
      if (disable) {
        await setLogChannel(
          client,
          interaction.guildId,
          destination,
          null,
        );

        return await InteractionHelper.safeEditReply(interaction, {
          embeds: [
            successEmbed(
              'Channel Cleared',
              `The **${DESTINATION_LABELS[destination]}** channel has been removed.`,
            ),
          ],
        });
      }

      // Validar canal
      if (!channel || channel.type !== ChannelType.GuildText) {
        return await replyUserError(interaction, {
          type: ErrorTypes.VALIDATION,
          message: 'Please provide a valid text channel.',
        });
      }

      // Verificar permissões do bot no canal
      const botMember = interaction.guild.members.me;

      const botPerms = channel.permissionsFor(botMember);

      if (
        !botPerms?.has([
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.EmbedLinks,
        ])
      ) {
        return await replyUserError(interaction, {
          type: ErrorTypes.PERMISSION,
          message: `I need **View Channel**, **Send Messages**, and **Embed Links** in ${channel}.`,
        });
      }

      // Salvar configuração
      await setLogChannel(
        client,
        interaction.guildId,
        destination,
        channel.id,
      );

      return await InteractionHelper.safeEditReply(interaction, {
        embeds: [
          successEmbed(
            'Channel Updated',
            `**${DESTINATION_LABELS[destination]}** logs will be sent to ${channel}.\nUse \`/logging dashboard\` to toggle event categories.`,
          ),
        ],
      });
    } catch (error) {
      logger.error('logging_channel error:', error);

      await replyUserError(interaction, {
        type: ErrorTypes.UNKNOWN,
        message: 'Failed to update the log channel.',
      });
    }
  },
};
