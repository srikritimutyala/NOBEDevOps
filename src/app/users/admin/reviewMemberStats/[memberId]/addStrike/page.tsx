import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/app/utils/supabase/server";
import AdminGuard from "../../../AdminGuard";
import { addStrike } from "../../actions";
import SeasonalBadge from "@/app/components/SeasonalBadge";

type AddStrikePageProps = {
    params: Promise<{
        memberId: string;
    }>;
};

export default async function AddStrikePage({ params }: AddStrikePageProps) {
    const { memberId } = await params;
    const supabase = await createClient();

    const [{ data: member }, { data: events }] = await Promise.all([
        supabase
            .from("People")
            .select("id, name, illinois_email, auth_id, role")
            .eq("id", Number(memberId))
            .single(),
        supabase
            .from("events")
            .select("id, name, date")
            .order("date", { ascending: false }),
    ]);

    if (!member?.auth_id) {
        redirect("/users/admin/reviewMemberStats");
    }

    const isAdminMember = member.role?.toUpperCase() === "ADMIN";

    return (
        <AdminGuard>
            <main className="app-shell">
                <div className="page-frame flex w-full flex-col gap-6">
                    <header className="hero-card">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <p className="eyebrow" style={{ margin: 0 }}>Administration</p>
                                    <SeasonalBadge />
                                </div>
                                <h1 className="page-title">
                                    Add Strike
                                </h1>
                                <p className="max-w-2xl text-sm leading-6 text-[color:var(--muted)]">
                                    Add a manual strike for {member.name ?? "this member"}.
                                </p>
                            </div>

                            <Link href="/users/admin/reviewMemberStats" className="btn-secondary">
                                Back to Member Stats
                            </Link>
                        </div>
                    </header>

                    <section className="panel">
                        <div className="mb-6 rounded-[12px] border border-[color:var(--border)] bg-[var(--surface-alt)] p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[color:var(--accent)]">
                                Selected member
                            </p>
                            <h2 className="mt-2 text-2xl font-semibold text-[color:var(--foreground)]">
                                {member.name ?? "Unnamed member"}
                            </h2>
                            <p className="mt-1 text-sm text-[color:var(--muted)]">
                                {member.illinois_email ?? "No email on file"}
                            </p>
                        </div>

                        {isAdminMember ? (
                            <div className="rounded-2xl border border-purple-200 bg-purple-50/80 p-6 text-center space-y-3">
                                <p className="text-sm font-bold text-purple-900">
                                    Admins are exempt from point requirements and strikes.
                                </p>
                                <p className="text-xs text-purple-700">
                                    Strikes cannot be assigned to officer or admin accounts.
                                </p>
                                <div className="pt-2">
                                    <Link href="/users/admin/reviewMemberStats" className="btn-secondary">
                                        Return to Member Stats
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <form action={addStrike} className="space-y-5">
                                <input type="hidden" name="memberId" value={member.id} />
                                <input type="hidden" name="memberAuthId" value={member.auth_id} />

                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-[color:var(--foreground)]">
                                        Related event
                                    </span>
                                    <select
                                        name="eventId"
                                        className="w-full rounded-2xl border border-[color:var(--border)] bg-[rgba(255,251,247,0.92)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none"
                                        defaultValue=""
                                    >
                                        <option value="">No event linked</option>
                                        {(events ?? []).map((event) => (
                                            <option key={event.id} value={event.id}>
                                                {event.name ?? "Unnamed event"} {event.date ? `(${formatDate(event.date)})` : ""}
                                            </option>
                                        ))}
                                    </select>
                                </label>

                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-[color:var(--foreground)]">
                                        Reason
                                    </span>
                                    <textarea
                                        name="reason"
                                        required
                                        rows={4}
                                        placeholder="Explain why this strike is being issued."
                                        className="w-full rounded-2xl border border-[color:var(--border)] bg-[rgba(255,251,247,0.92)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none"
                                    />
                                </label>

                                <label className="block space-y-2">
                                    <span className="text-sm font-medium text-[color:var(--foreground)]">
                                        Admin note
                                    </span>
                                    <textarea
                                        name="adminNote"
                                        rows={3}
                                        placeholder="Optional internal note."
                                        className="w-full rounded-2xl border border-[color:var(--border)] bg-[rgba(255,251,247,0.92)] px-4 py-3 text-sm text-[color:var(--foreground)] outline-none"
                                    />
                                </label>

                                <div className="flex justify-end gap-3">
                                    <Link href="/users/admin/reviewMemberStats" className="btn-secondary">
                                        Cancel
                                    </Link>
                                    <button type="submit" className="btn-primary">
                                        Submit Strike
                                    </button>
                                </div>
                            </form>
                        )}
                    </section>
                </div>
            </main>
        </AdminGuard>
    );
}

function formatDate(value: string | null) {
    if (!value) return "Unknown date";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "Unknown date";

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    }).format(date);
}