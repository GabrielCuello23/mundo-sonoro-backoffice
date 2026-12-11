import spanish from '@/i18n/es.json';
let current: Record<string, string> = spanish;
export function setRuntimeTranslations(dictionary: Record<string, string>) { current = dictionary; }
export function translateRuntime(key: string): string { return current[key] ?? (spanish as Record<string, string>)[key] ?? key; }
