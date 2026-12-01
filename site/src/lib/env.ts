export const SITE_ENV = process.env.SITE_ENV === 'production' ? 'production' : 'preview';
export const IS_PRODUCTION = SITE_ENV === 'production';
