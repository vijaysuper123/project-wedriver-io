type LogLevel = 'info' | 'warn' | 'error';

const levelPriority: Record<LogLevel, number> = {
	info: 1,
	warn: 2,
	error: 3
};

const configuredLevel = ((process.env.TEST_LOG_LEVEL || 'info').toLowerCase()) as LogLevel;
const activeLevel = levelPriority[configuredLevel] ? configuredLevel : 'info';
const loggerName = 'RetirementCalculator';

function shouldLog(level: LogLevel): boolean {
	return levelPriority[level] >= levelPriority[activeLevel];
}

function formatMessage(level: Uppercase<LogLevel>, message: string): string {
	return `[${loggerName}] [${level}] ${message}`;
}

function write(level: LogLevel, message: string): void {
	if (!shouldLog(level)) {
		return;
	}

	const formattedMessage = formatMessage(level.toUpperCase() as Uppercase<LogLevel>, message);

	if (level === 'error') {
		console.error(formattedMessage);
		return;
	}

	if (level === 'warn') {
		console.warn(formattedMessage);
		return;
	}

	console.log(formattedMessage);
}

const log = {
	info: (message: string) => write('info', message),
	warn: (message: string) => write('warn', message),
	error: (message: string) => write('error', message)
};

export default log;
