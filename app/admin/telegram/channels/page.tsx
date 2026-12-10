import { redirect } from "next/navigation";

// Channels management merged into /admin/telegram (one row per office,
// channel chips inside it). Keep the old URL working.
export default function AdminChannelsRedirect() {
    redirect("/admin/telegram");
}
