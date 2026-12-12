/** Install the missing primitive only in the realm hosting the PDF renderer. */
export function ensurePdfPromiseSupport() {
    if (typeof Promise.withResolvers === 'function') return;
    Object.defineProperty(Promise, 'withResolvers', {
        configurable: true,
        writable: true,
        value: function withResolvers() {
            let resolve, reject;
            const promise = new this((fulfill, fail) => { resolve = fulfill; reject = fail; });
            return { promise, resolve, reject };
        },
    });
}
