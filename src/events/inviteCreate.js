import { Events } from 'discord.js';
import { updateInviteCache } from '../services/inviteTracker.js';

export default {
  name: Events.InviteCreate,
  once: false,

  async execute(invite) {
    updateInviteCache(invite);
  }
};
