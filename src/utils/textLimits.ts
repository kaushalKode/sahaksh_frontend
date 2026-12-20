export const BIO_CHAR_LIMIT = 120;
export const COMMENT_CHAR_LIMIT = 250;

export function charCount(value: string) {
  return value.length;
}

export function limitChars(value: string, limit: number) {
  return value.slice(0, limit);
}

export function wordCount(value: string) {
  return value.trim() ? value.trim().split(/\s+/).length : 0;
}

export function withinWordLimit(value: string, limit: number) {
  return wordCount(value) <= limit;
}

export function limitWords(value: string, limit: number) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  return words.length > limit ? words.slice(0, limit).join(" ") : value;
}
