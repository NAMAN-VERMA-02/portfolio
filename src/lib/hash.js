// Browser SHA-256. It exists only on https and localhost, which is where this site runs.
const bytes = (s) => new TextEncoder().encode(s);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const algo = { name: 'HMAC', hash: 'SHA-256' };

export const sha256 = async (s) => hex(await crypto.subtle.digest('SHA-256', bytes(s)));
export const hmac = async (key, s) => hex(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', bytes(key), algo, false, ['sign']), bytes(s)));
