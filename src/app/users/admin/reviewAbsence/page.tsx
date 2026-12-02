import { createClient } from "@/app/utils/supabase/server";
import Link from "next/link";
import AdminGuard from "../AdminGuard";
import ReviewAbsenceClient, { type ReviewAbsenceItem } from "./reviewAbsenceClient";
import SeasonalBadge from "@/app/components/SeasonalBadge";

export const dynamic = "force-dynamic";
export const revalidate = 0;

type ExcusedAbsenceRow = {
  id: string;
  user_id: string | null;
  event_id: string | null;
  reason: string | null;
  status: string | null;
  submitted_at: string | null;
  admin_response: string | null;
  reviewed_at: string | null;
  email_sent: boolean | null;
  email_error: string | null;
  image_url: string | null;
};

type PersonRow = {
  auth_id: string | null;
  name: string | null;
  illinois_email: string | null;
};

type EventRow = {
  id: string;
  name: string | null;
  date: string | null;
  is_mandatory: boolean | null;
};

export default async function ReviewAbsence() {
  const supabase = await createClient();

  const [absencesRes, peopleRes, eventsRes] = await Promise.all([
    supabase
      .from("excused_absences")
      .select("id, user_id, event_id, reason, status, submitted_at, admin_response, reviewed_at, email_sent, email_error, image_url")
      .order("submitted_at", { ascending: false }),
    supabase
      .from("People")
      .select("auth_id, name, illinois_email"),
    supabase
      .from("events")
      .select("id, name, date, is_mandatory"),
  ]);

  const error = absencesRes.error ?? peopleRes.error ?? eventsRes.error;
  const absences = (absencesRes.data ?? []) as ExcusedAbsenceRow[];
  const people = (peopleRes.data ?? []) as PersonRow[];
  const events = (eventsRes.data ?? []) as EventRow[];
  const eventById = new Map(events.map((e) => [e.id, e]));
  const submitterByAuthId = new Map(
    people
      .filter((person) => person.auth_id)
      .map((person) => [
        person.auth_id as string,
        person.name?.trim() || person.illinois_email?.trim() || person.auth_id,
      ])
  );

  const items: ReviewAbsenceItem[] = absences.map((absence) => {
    const event = absence.event_id ? eventById.get(absence.event_id) : undefined;
    return {
      id: absence.id,
      submitterLabel: absence.user_id
        ? submitterByAuthId.get(absence.user_id) ?? absence.user_id
        : "N/A",
      eventName: event?.name ?? null,
      eventDate: event?.date ?? null,
      isMandatory: event?.is_mandatory ?? false,
      reason: absence.reason,
      status: absence.status,
      submittedAt: absence.submitted_at,
      adminResponse: absence.admin_response,
      reviewedAt: absence.reviewed_at,
      emailSent: absence.email_sent,
      emailError: absence.email_error,
      imageUrl: absence.image_url,
    };
  });

  return (
    <AdminGuard>
      <main className="app-shell">
        <div className="page-frame page-stack">
        <header>
          <div className="flex items-center gap-2" style={{ marginBottom: "8px" }}>
            <p className="eyebrow" style={{ margin: 0 }}>Administration</p>
            <SeasonalBadge />
          </div>
          <h1 className="page-title" style={{ fontSize: "2.7rem" }}>Review absences</h1>
          <p className="page-subtitle">
            Review submitted absence requests, send a response, and update request status.
          </p>
          <div style={{ marginTop: "16px" }}>
            <Link href="/users/admin" className="btn-secondary">
              Back to Admin
            </Link>
          </div>
        </header>

        {error ? (
          <section className="message-error">
            Failed to load absence requests: {error.message}
          </section>
        ) : (
          <ReviewAbsenceClient items={items} />
        )}
        </div>
      </main>
    </AdminGuard>
  );
}
