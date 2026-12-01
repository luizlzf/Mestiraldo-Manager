
import {
    getGuildConfig,
    patchGuildConfig,
} from './config/guildConfig.js';

export const FORMULA1_CHANNELS = [
    'news',
    'calendar',
    'standings',
    'results',
    'broadcasts',
    'circuits',
];

const DEFAULT_FORMULA1_CONFIG = {
    enabled: false,
    channels: {
        news: null,
        calendar: null,
        standings: null,
        results: null,
        broadcasts: null,
        circuits: null,
    },
};

export async function getFormula1Config(client, guildId) {
    const config = await getGuildConfig(client, guildId);

    return {
        ...DEFAULT_FORMULA1_CONFIG,
        ...(config.formula1 || {}),
        channels: {
            ...DEFAULT_FORMULA1_CONFIG.channels,
            ...(config.formula1?.channels || {}),
        },
    };
}

export async function setFormula1Channel(
    client,
    guildId,
    channelKey,
    channelId,
) {
    if (!FORMULA1_CHANNELS.includes(channelKey)) {
        throw new Error('Invalid Formula 1 channel key.');
    }

    const current = await getFormula1Config(client, guildId);

    return await patchGuildConfig(client, guildId, {
        formula1: {
            ...current,
            channels: {
                ...current.channels,
                [channelKey]: channelId,
            },
        },
    });
}

export async function setFormula1Enabled(client, guildId, enabled) {
    const current = await getFormula1Config(client, guildId);

    return await patchGuildConfig(client, guildId, {
        formula1: {
            ...current,
            enabled: Boolean(enabled),
        },
    });
}

export async function getFormula1Status(client, guildId) {
    const config = await getFormula1Config(client, guildId);

    const configuredChannels = FORMULA1_CHANNELS.filter(
        (key) => Boolean(config.channels[key]),
    );

    return {
        enabled: config.enabled,
        channels: config.channels,
        configuredChannels,
        totalChannels: FORMULA1_CHANNELS.length,
        configuredCount: configuredChannels.length,
        ready: configuredChannels.length === FORMULA1_CHANNELS.length,
    };
}

