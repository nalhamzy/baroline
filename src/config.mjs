// Site settings. Override with environment variables at build time.
const env = typeof process !== 'undefined' ? process.env : {};

export const SITE_URL = (env.SITE_URL || 'https://nalhamzy.github.io/baroline').replace(/\/$/, '');
export const BASE = new URL(SITE_URL + '/').pathname; // "/baroline/" on GitHub Pages, "/" on a own domain
export const RELAY = (env.BAROLINE_API || 'https://baroline-relay.onrender.com').replace(/\/$/, '');

// Empty until the app is live in that store; the pages then say "coming soon".
export const APP_STORE_URL = env.APP_STORE_URL || '';
export const PLAY_URL = env.PLAY_URL || '';

export const SIZE_HPA = 6; // the change size the pages call out (the app's "medium")
export const CONTACT = 'support@idealailabs.com';
export const SITE_NAME = 'Baroline';
