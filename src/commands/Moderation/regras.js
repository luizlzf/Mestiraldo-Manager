import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    ChannelType,
    EmbedBuilder,
    MessageFlags
} from 'discord.js';

export default {
    data: new SlashCommandBuilder()
        .setName('regras')
        .setDescription('Publicar as regras do servidor')

        .addSubcommand(subcommand =>
            subcommand
                .setName('publicar')
                .setDescription('Publicar as regras em um canal')

                .addChannelOption(option =>
                    option
                        .setName('canal')
                        .setDescription('Canal onde as regras serão publicadas')
                        .addChannelTypes(
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        )
                        .setRequired(true)
                )

                .addStringOption(option =>
                    option
                        .setName('texto')
                        .setDescription('Digite o texto das regras')
                        .setMaxLength(4000)
                        .setRequired(true)
                )
        )

        .setDefaultMemberPermissions(
            PermissionFlagsBits.ManageGuild
        ),

    category: 'moderation',

    async execute(interaction) {
        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        try {
            const canal = interaction.options.getChannel('canal');
            const texto = interaction.options.getString('texto');

            const embed = new EmbedBuilder()
                .setColor('#E10600')
                .setTitle('📜 Regras do servidor')
                .setDescription(texto)
                .setFooter({
                    text: `${interaction.guild.name} • Leia atentamente`
                })
                .setTimestamp();

            await canal.send({
                embeds: [embed]
            });

            return interaction.editReply({
                content: `✅ Regras publicadas com sucesso em ${canal}!`
            });

        } catch (error) {
            console.error('[REGRAS]', error);

            return interaction.editReply({
                content: '❌ Não foi possível publicar as regras.'
            });
        }
    }
};
