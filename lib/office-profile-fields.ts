export const officeProfileLimits = { description: 500, city: 80, address: 220, mapsUrl: 2048, website: 2048, whatsapp: 32 } as const;
export type OfficeProfileField = keyof typeof officeProfileLimits;
export const officeProfileFields = Object.keys(officeProfileLimits) as OfficeProfileField[];

const westernDigits = (value: string) => value.replace(/[\u0660-\u0669\u06f0-\u06f9]/g, d => String(d.charCodeAt(0) & 15));
export function normalizeOfficeProfileField(field: OfficeProfileField, input: string): string | null {
    const value = input.trim();
    if (!value) return '';
    if (value.length > officeProfileLimits[field]) return null;
    if (field === 'whatsapp') {
        const number = westernDigits(value).replace(/[ ()-]/g, '');
        return /^\+[1-9][0-9]{7,14}$/.test(number) ? number : null;
    }
    if (field === 'website' || field === 'mapsUrl') {
        if (/\s|[\\\u0000-\u001f\u007f]/u.test(value)) return null;
        try {
            const url = new URL(value);
            if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || !url.hostname.includes('.') || url.href.length > officeProfileLimits[field]) return null;
            if (field === 'mapsUrl' && !(url.protocol === 'https:' && !url.port && (
                (url.hostname === 'maps.app.goo.gl' && /^\/[\w-]+\/?$/.test(url.pathname)) ||
                (url.hostname === 'goo.gl' && /^\/maps\/[\w-]+\/?$/.test(url.pathname)) ||
                (['google.com', 'www.google.com', 'google.com.sa', 'www.google.com.sa'].includes(url.hostname) && /^\/maps(?:\/|$)/.test(url.pathname)) ||
                (['maps.google.com', 'maps.google.com.sa'].includes(url.hostname) && /^\/(?:maps(?:\/|$)|$)/.test(url.pathname))
            ))) return null;
            return url.href;
        } catch { return null; }
    }
    return value;
}

export const officeProfileErrors: Record<OfficeProfileField, string> = {
    description: 'النبذة حدّها 500 حرف.', city: 'المدينة حدّها 80 حرف.', address: 'العنوان حدّه 220 حرف.',
    mapsUrl: 'اكتب رابط خرائط جوجل مباشر يبدأ بـ https://.', website: 'اكتب رابط موقع يبدأ بـ https:// أو http://.',
    whatsapp: 'اكتب رقم واتساب برمز الدولة، مثل +9665XXXXXXXX.',
};
