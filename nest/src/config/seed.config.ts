export interface SeedConfig {
    enabled: boolean;
    delayBeforeSeeding: number; // ms
    autoSeedOnStartup: boolean;
    seedOnlyIfEmpty: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export const defaultSeedConfig: SeedConfig = {
    enabled: process.env.SEED_ENABLED === 'true',
    delayBeforeSeeding: parseInt(process.env.SEED_DELAY),
    autoSeedOnStartup: process.env.SEED_AUTO_STARTUP === 'true',
    seedOnlyIfEmpty: process.env.SEED_ONLY_IF_EMPTY === 'true',
    logLevel: (process.env.SEED_LOG_LEVEL as any)
};

export const getSeedConfig = (): SeedConfig => {
    return { ...defaultSeedConfig };
};
