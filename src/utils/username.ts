export const sanitizeUsername = (value: string) => value.replace(/[^a-zA-Z0-9_]/g, "");
