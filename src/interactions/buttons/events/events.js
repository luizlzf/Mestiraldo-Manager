
import { handleEventButton } from '../../../handlers/eventButtons.js';

export default [
    {
        name: 'events',
        execute: async (interaction, client, args) => {
            await handleEventButton(interaction, client, args);
        }
    }
];
