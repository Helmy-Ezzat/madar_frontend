export const officePageTitle = (name: string, city?: string) => `${name.trim()} - مكتب توظيف${city?.trim() ? ` في ${city.trim()}` : ''} | مدار`;
