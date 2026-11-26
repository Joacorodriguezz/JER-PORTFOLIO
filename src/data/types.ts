export type Lang = 'es' | 'en';
/** Texto localizado. Todo el copy con idioma vive en `src/data/*` y `src/i18n/*`. */
export type L<T = string> = { es: T; en: T };
export const t = <T>(v: L<T>, lang: Lang): T => v[lang];
