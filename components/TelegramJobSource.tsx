import { telegramSourceLabel } from "@/lib/telegram-source-label";

export default function TelegramJobSource({ username, postedBy }: {
    username?: string;
    postedBy?: string;
}) {
    const label = !postedBy && telegramSourceLabel(username);
    if (!label) return null;

    return (
        <p className="text-xs leading-5 text-slate-600">
            <span className="font-semibold">المصدر: </span>{label}
        </p>
    );
}
