
import { randomUUID } from 'node:crypto';
import { getEventsKey } from './database/keys.js';

const guildQueues = new Map();

function normalizeEvents(data) {
    return Array.isArray(data) ? data : [];
}

// Serializa alterações para evitar gravações simultâneas no mesmo servidor.
async function withGuildLock(guildId, operation) {
    const previous = guildQueues.get(guildId) || Promise.resolve();

    const current = previous
        .catch(() => {})
        .then(operation);

    guildQueues.set(guildId, current);

    try {
        return await current;
    } finally {
        if (guildQueues.get(guildId) === current) {
            guildQueues.delete(guildId);
        }
    }
}

export async function getGuildEvents(client, guildId) {
    const key = getEventsKey(guildId);
    const data = await client.db.get(key, []);

    return normalizeEvents(data);
}

export async function saveGuildEvents(client, guildId, events) {
    const key = getEventsKey(guildId);

    await client.db.set(key, normalizeEvents(events));
}

export async function getGuildEvent(client, guildId, eventId) {
    const events = await getGuildEvents(client, guildId);

    return events.find(event => event.id === eventId) || null;
}

export async function createGuildEvent(client, guildId, data) {
    return withGuildLock(guildId, async () => {
        const events = await getGuildEvents(client, guildId);

        const event = {
            id: randomUUID(),
            guildId,
            title: data.title,
            description: data.description || '',
            date: data.date,
            location: data.location || '',
            channelId: data.channelId || null,
            createdBy: data.createdBy,
            participants: [],
            status: 'scheduled',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        events.push(event);

        await saveGuildEvents(client, guildId, events);

        return event;
    });
}

export async function updateGuildEvent(client, guildId, eventId, changes) {
    return withGuildLock(guildId, async () => {
        const events = await getGuildEvents(client, guildId);

        const index = events.findIndex(
            event => event.id === eventId
        );

        if (
            index === -1 ||
            events[index].status !== 'scheduled'
        ) {
            return null;
        }

        const protectedFields = [
            'id',
            'guildId',
            'createdBy',
            'createdAt',
            'participants',
            'status'
        ];

        const safeChanges = { ...changes };

        for (const field of protectedFields) {
            delete safeChanges[field];
        }

        events[index] = {
            ...events[index],
            ...safeChanges,
            updatedAt: new Date().toISOString()
        };

        await saveGuildEvents(client, guildId, events);

        return events[index];
    });
}

export async function cancelGuildEvent(client, guildId, eventId) {
    return withGuildLock(guildId, async () => {
        const events = await getGuildEvents(client, guildId);

        const index = events.findIndex(
            event => event.id === eventId
        );

        if (
            index === -1 ||
            events[index].status !== 'scheduled'
        ) {
            return null;
        }

        events[index] = {
            ...events[index],
            status: 'cancelled',
            updatedAt: new Date().toISOString()
        };

        await saveGuildEvents(client, guildId, events);

        return events[index];
    });
}

export async function joinGuildEvent(client, guildId, eventId, userId) {
    return withGuildLock(guildId, async () => {
        const events = await getGuildEvents(client, guildId);

        const event = events.find(item => item.id === eventId);

        if (!event || event.status !== 'scheduled') {
            return {
                success: false,
                reason: 'unavailable'
            };
        }

        if (!event.participants.includes(userId)) {
            event.participants.push(userId);
            event.updatedAt = new Date().toISOString();

            await saveGuildEvents(client, guildId, events);

            return {
                success: true,
                event
            };
        }

        return {
            success: false,
            reason: 'already_joined'
        };
    });
}

export async function leaveGuildEvent(client, guildId, eventId, userId) {
    return withGuildLock(guildId, async () => {
        const events = await getGuildEvents(client, guildId);

        const event = events.find(item => item.id === eventId);

        if (!event) {
            return {
                success: false,
                reason: 'not_found'
            };
        }

        if (!event.participants.includes(userId)) {
            return {
                success: false,
                reason: 'not_joined'
            };
        }

        event.participants = event.participants.filter(
            id => id !== userId
        );

        event.updatedAt = new Date().toISOString();

        await saveGuildEvents(client, guildId, events);

        return {
            success: true,
            event
        };
    });
}
