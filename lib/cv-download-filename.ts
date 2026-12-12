/** Madar's private download endpoint emits an RFC 5987 UTF-8 filename or CV.pdf. */
export function cvDownloadFilename(disposition: string | null): string {
    const encoded = disposition?.match(/(?:^|;)\s*filename\*=UTF-8''([A-Za-z0-9!#$&+.^_`|~%\-]+)\s*(?:;|$)/i)?.[1];
    if (!encoded) return "CV.pdf";
    try {
        const name = decodeURIComponent(encoded);
        if ([...name].length > 89 || !/^.+\.pdf$/iu.test(name)
            || /[\\/<>:"|?*\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(name)
            || /^[\s.]|^(?:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])\./iu.test(name)) return "CV.pdf";
        return name;
    } catch {
        return "CV.pdf";
    }
}
