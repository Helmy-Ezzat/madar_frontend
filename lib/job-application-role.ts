export const JOBSEEKER_ONLY_MESSAGE = "التقديم داخل مدار متاح لحسابات الباحثين عن عمل بس.";

export function getApplicationAccountAccess(
    uid: string | undefined,
    account: { firebaseUid: string; role: string; isAdmin?: boolean } | null,
): "guest" | "unverified" | "jobseeker" | "blocked" {
    if (!uid) return "guest";
    if (!account || account.firebaseUid !== uid) return "unverified";
    return account.role === "user" && account.isAdmin !== true ? "jobseeker" : "blocked";
}
