export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
    debug(message: string, ...meta: unknown[]): void;
    info(message: string, ...meta: unknown[]): void;
    warn(message: string, ...meta: unknown[]): void;
    error(message: string, ...meta: unknown[]): void;
}

const LEVELS: Record<LogLevel, number> = {
    debug: 10,
    info: 20,
    warn: 30,
    error: 40,
};

const configuredLevel = (process.env.LOG_LEVEL as LogLevel | undefined) ?? 'info';
const threshold = LEVELS[configuredLevel] ?? LEVELS.info;

function write(level: LogLevel, scope: string, message: string, meta: unknown[]): void {
    if (LEVELS[level] < threshold) return;
    const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const line = `${timestamp} [${level}] [${scope}] ${message}`;
    if (level === 'error') console.error(line, ...meta);
    else if (level === 'warn') console.warn(line, ...meta);
    else console.log(line, ...meta);
}

export function createLogger(scope: string): Logger {
    return {
        debug: (message, ...meta) => write('debug', scope, message, meta),
        info: (message, ...meta) => write('info', scope, message, meta),
        warn: (message, ...meta) => write('warn', scope, message, meta),
        error: (message, ...meta) => write('error', scope, message, meta),
    };
}
