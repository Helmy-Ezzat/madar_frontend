/** Ownership claims remain disabled until explicitly enabled at build time. */
export const officeClaimsEnabled = process.env.NEXT_PUBLIC_OFFICE_CLAIMS_ENABLED === 'true';
export const officeClaimsDisabledMessage = 'طلبات ملكية المكاتب متوقفة حاليًا.';
