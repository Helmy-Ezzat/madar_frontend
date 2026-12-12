export function isOwnOfficeJob(posterUid: string | undefined, viewerUid: string | undefined): boolean {
    return !!viewerUid && posterUid !== "madar" && posterUid === viewerUid;
}
