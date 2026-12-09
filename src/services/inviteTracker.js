const INVITE_ROLE_ID = '1578162356914094151';
const V1_ROLE_ID = '1577750435027226755';

const inviteCache = new Map();

export async function loadGuildInvites(client) {
  for (const guild of client.guilds.cache.values()) {
    try {
      const invites = await guild.invites.fetch();

      inviteCache.set(
        guild.id,
        new Map(
          invites.map(invite => [
            invite.code,
            {
              uses: invite.uses ?? 0,
              inviterId: invite.inviter?.id ?? null
            }
          ])
        )
      );

      console.log(`[Mestiraldo Manager] Convites carregados: ${guild.name}`);
    } catch (error) {
      console.error(
        `[Mestiraldo Manager] Erro ao carregar convites de ${guild.name}:`,
        error
      );
    }
  }
}

export function updateInviteCache(invite) {
  if (!invite.guild) return;

  const cache = inviteCache.get(invite.guild.id) ?? new Map();

  cache.set(invite.code, {
    uses: invite.uses ?? 0,
    inviterId: invite.inviter?.id ?? null
  });

  inviteCache.set(invite.guild.id, cache);
}

export async function handleMemberJoin(member, welcomeChannelId) {
  const { guild } = member;

  try {
    const previousInvites = inviteCache.get(guild.id);

    if (!previousInvites) {
      console.warn('[Mestiraldo Manager] Cache de convites não inicializado.');
      return;
    }

    const currentInvites = await guild.invites.fetch();

    const increased = currentInvites.filter(invite => {
      const previous = previousInvites.get(invite.code);

      return previous &&
        (invite.uses ?? 0) > previous.uses;
    });

    inviteCache.set(
      guild.id,
      new Map(
        currentInvites.map(invite => [
          invite.code,
          {
            uses: invite.uses ?? 0,
            inviterId: invite.inviter?.id ?? null
          }
        ])
      )
    );

    if (increased.size !== 1) {
      if (increased.size > 1) {
        console.warn(
          '[Mestiraldo Manager] Mais de um convite teve aumento de uso.'
        );
      }
      return;
    }

    const usedInvite = increased.first();
    const inviterId = usedInvite.inviter?.id;

    if (!inviterId) return;

    const inviter = await guild.members.fetch(inviterId).catch(() => null);

    if (!inviter?.roles.cache.has(INVITE_ROLE_ID)) return;

    const role = guild.roles.cache.get(V1_ROLE_ID);

    if (!role) {
      console.error('[Mestiraldo Manager] Cargo V1 não encontrado.');
      return;
    }

    await member.roles.add(role);

    const channel = guild.channels.cache.get(welcomeChannelId);

    if (channel?.isTextBased()) {
      await channel.send({
        content: `🎟️ Entrou pelo convite de ${inviter}.`,
        allowedMentions: {
          users: [inviter.id]
        }
      });
    }

    console.log(
      `[Mestiraldo Manager] ${member.user.tag} entrou pelo convite de ${inviter.user.tag}.`
    );
  } catch (error) {
    console.error(
      '[Mestiraldo Manager] Erro ao identificar convite:',
      error
    );
  }
}
