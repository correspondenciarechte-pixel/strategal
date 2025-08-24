export interface SeedConfig {
    enabled: boolean;
    delayBeforeSeeding: number; // ms
    autoSeedOnStartup: boolean;
    seedOnlyIfEmpty: boolean;
    logLevel: 'debug' | 'info' | 'warn' | 'error';
}

export const defaultSeedConfig: SeedConfig = {
    enabled: process.env.SEED_ENABLED === 'true' || true,
    delayBeforeSeeding: parseInt(process.env.SEED_DELAY) || 5000,
    autoSeedOnStartup: process.env.SEED_AUTO_STARTUP === 'true' || true,
    seedOnlyIfEmpty: process.env.SEED_ONLY_IF_EMPTY === 'true' || true,
    logLevel: (process.env.SEED_LOG_LEVEL as any) || 'info'
};

export const getSeedConfig = (): SeedConfig => {
    return { ...defaultSeedConfig };
};
