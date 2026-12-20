import { ExternalLink, Globe, MapPin, MessageCircle } from 'lucide-react';
import { normalizeOfficeProfileField } from '@/lib/office-profile-fields';

export type OfficeContact = { address?: string; mapsUrl?: string; website?: string; whatsapp?: string };

export default function OfficePublicContact({ address = '', mapsUrl = '', website = '', whatsapp = '' }: OfficeContact) {
    const maps = normalizeOfficeProfileField('mapsUrl', mapsUrl);
    const site = normalizeOfficeProfileField('website', website);
    const phone = normalizeOfficeProfileField('whatsapp', whatsapp);
    if (!address.trim() && !maps && !site && !phone) return null;
    const link = 'inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-semibold text-primary hover:bg-primary-tint focus-visible:outline-2 focus-visible:outline-primary';
    return <section aria-label="عنوان المكتب والتواصل" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-3 py-3 sm:px-5">
        {address.trim() && <p className="flex min-h-10 w-full items-center gap-2 text-sm font-medium text-text-main sm:w-auto"><MapPin size={17} className="shrink-0 text-primary" aria-hidden /><span dir="auto" className="break-words">{address.trim()}</span></p>}
        {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className={link}><MapPin size={16} aria-hidden />خرائط جوجل<ExternalLink size={13} aria-hidden /></a>}
        {site && <a href={site} target="_blank" rel="noopener noreferrer" className={link}><Globe size={16} aria-hidden />الموقع الرسمي<ExternalLink size={13} aria-hidden /></a>}
        {phone && <a href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noopener noreferrer" className={link}><MessageCircle size={16} aria-hidden />واتساب المكتب<ExternalLink size={13} aria-hidden /></a>}
    </section>;
}
