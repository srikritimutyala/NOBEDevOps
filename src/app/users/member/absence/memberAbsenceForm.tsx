'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState, useEffect } from 'react';
import { createClient } from '../../../utils/supabase/client';
import SeasonalBadge from '@/app/components/SeasonalBadge';

interface AbsenceRecord {
    id: string;
    event_id: string | null;
    reason: string | null;
    submitted_at: string | null;
    reviewed_by: string | null;
    reviewed_at: string | null;
    status: string | null;
}

interface Event {
    id: string;
    name: string;
    date: string;
    is_mandatory?: boolean | null;
}


function formatAbsenceDate(value: string | null | undefined): string {
    if (!value) return 'N/A';
    const clean = value.includes(' ') && !value.includes('T') ? value.replace(' ', 'T') : value;
    const normalized = clean.endsWith('Z') || clean.includes('+') || /-\d{2}:\d{2}$/.test(clean) ? clean : `${clean}Z`;
    const d = new Date(normalized);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric' });
}

export default function AbsencePage() {
    const supabase = createClient();

    const [formData, setFormData] = useState({
        eventId: '',
        reason: '',
    });

    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [absences, setAbsences] = useState<AbsenceRecord[]>([]);
    const [absencesLoading, setAbsencesLoading] = useState(true);
    const [absencesError, setAbsencesError] = useState<string | null>(null);
    const [events, setEvents] = useState<Event[]>([]);
    const [eventsLoading, setEventsLoading] = useState(true);
    const [imageFile, setImageFile] = useState<File | null>(null);

    const pathname = usePathname();
    const currentPath = pathname?.replace(/\/$/, '') || '';
    const searchParams = useSearchParams();

    const eventsMap = Object.fromEntries(events.map((e) => [e.id, e]));

    const fetchAbsences = async () => {
        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            setAbsencesError(userError?.message || 'Unable to load absences');
            setAbsences([]);
            setAbsencesLoading(false);
            return;
        }

        const { data, error } = await supabase
            .from('excused_absences')
            .select('id, event_id, reason, submitted_at, reviewed_by, reviewed_at, status')
            .eq('user_id', user.id)
            .order('submitted_at', { ascending: false });

        if (error) {
            setAbsencesError(error.message);
            setAbsences([]);
        } else {
            const unique = (data || []).reduce<AbsenceRecord[]>((acc, current) => {
                const exists = current.event_id && acc.some((item) => item.event_id === current.event_id);
                if (!exists) {
                    acc.push(current);
                }
                return acc;
            }, []);
            setAbsences(unique);
            setAbsencesError(null);
        }

        setAbsencesLoading(false);
    };


    useEffect(() => {
        fetchAbsences();

        const fetchEvents = async () => {
            const { data } = await supabase
                .from('events')
                .select('id, name, date, is_mandatory')
                .order('date', { ascending: false });

            setEvents(data || []);
            setEventsLoading(false);
        };


        fetchEvents();
    }, []);

    useEffect(() => {
        const eventId = searchParams.get('eventId');

        if (eventId) {
            setFormData((prev) => ({ ...prev, eventId }));
        }
    }, [searchParams]);

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        if (submitting) return;

        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            console.error('User not logged in:', { userError, user });
            alert('You must be logged in to submit an absence form');
            return;
        }

        const selectedEvent = eventsMap[formData.eventId];

        const alreadySubmitted = absences.some((a) => a.event_id === formData.eventId);
        if (alreadySubmitted) {
            alert('You have already submitted an absence request for this event.');
            return;
        }

        setSubmitting(true);

        try {
            let imageUrl: string | null = null;

            if (imageFile) {
                const filePath = `${user.id}/${Date.now()}-${imageFile.name}`;

                const { error: uploadError } = await supabase.storage
                    .from('absence-images')
                    .upload(filePath, imageFile);

                if (uploadError) {
                    console.error('Image upload error:', uploadError);
                    alert(`Image upload failed: ${uploadError.message}`);
                    return;
                }

                const { data } = supabase.storage
                    .from('absence-images')
                    .getPublicUrl(filePath);

                imageUrl = data.publicUrl;
            }

            const { error } = await supabase
                .from('excused_absences')
                .insert([
                    {
                        user_id: user.id,
                        event_id: formData.eventId || null,
                        reason: formData.reason,
                        submitted_at: new Date().toISOString(),
                        status: 'PENDING',
                        image_url: imageUrl,
                    },
                ]);

            if (error) {
                console.error('Insert error:', error);
                return;
            }

            try {
                await fetch('/api/send-email', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        to: process.env.NEXT_PUBLIC_ADMIN_NOTIFICATION_EMAIL ?? '',
                        subject: `New Absence Form Submission - ${selectedEvent?.name ?? 'Event'}`,
                        message: `An absence form has been submitted.\n\nEvent Missed: ${selectedEvent?.name ?? 'Unknown'} (${selectedEvent?.is_mandatory ? 'Mandatory' : 'Optional'})\n\nReason: ${formData.reason}`,
                    }),
                });
            } catch (emailError) {
                console.error('Email send error:', emailError);
            }

            setSubmitted(true);
            setFormData({ eventId: '', reason: '' });
            setImageFile(null);
            setTimeout(() => setSubmitted(false), 3000);
            await fetchAbsences();
        } finally {
            setSubmitting(false);
        }
    };


    return (
        <div className="app-shell">
            <div className="page-frame page-stack">
                <section className="hero-card">
                    <div className="pill-nav">
                        <Link href="/users/member" className="pill-link">
                            Event Calendar
                        </Link>

                        <span className={currentPath === '/users/member/absence' ? 'pill-link-active' : 'pill-link'}>
                            Absence Form
                        </span>
                    </div>

                    <div className="flex items-center gap-2" style={{ marginTop: '20px', marginBottom: '8px' }}>
                        <p className="eyebrow" style={{ margin: 0 }}>
                            Member
                        </p>
                        <SeasonalBadge />
                    </div>

                    <h1 className="page-title">Absence requests</h1>
                    <p className="page-subtitle">Submit a request and review your excused absences.</p>
                </section>

                <div className="surface-grid two-up">
                    <section className="panel">
                        <div className="panel-header">
                            <div>
                                <p className="eyebrow">Submit</p>
                                <h2 className="section-title">Submit absence</h2>
                            </div>
                        </div>

                        {submitted && (
                            <div className="message-success" style={{ marginBottom: '24px' }}>
                                Absence form submitted successfully!
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="field-group">
                            <div className="field-group">
                                <label htmlFor="eventId" className="field-label">
                                    Event missed
                                </label>

                                <select
                                    id="eventId"
                                    name="eventId"
                                    value={formData.eventId}
                                    onChange={handleChange}
                                    required
                                    className="field-select"
                                    disabled={eventsLoading}
                                >
                                    <option value="">
                                        {eventsLoading
                                            ? 'Loading events...'
                                            : events.length === 0
                                            ? 'No events available'
                                            : 'Select an event'}
                                    </option>

                                    {(() => {
                                        const now = Date.now();
                                        const twentyFourHoursFromNow = now + 24 * 60 * 60 * 1000;

                                        return events.map((event) => {
                                            const eventTime = new Date(event.date).getTime();
                                            const isTooLate = eventTime <= twentyFourHoursFromNow;
                                            return (
                                                <option 
                                                    key={event.id} 
                                                    value={event.id}
                                                    disabled={isTooLate}
                                                >
                                                    {event.name} {event.is_mandatory ? '(Mandatory)' : '(Optional)'} — {new Date(event.date).toLocaleDateString('en-US', {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    })} {isTooLate ? '(Too late to submit)' : ''}
                                                </option>
                                            );
                                        });
                                    })()}

                                </select>
                                <p className="text-xs text-[color:var(--muted)] mt-1">Note: You must submit an absence request at least 24 hours before the event starts.</p>

                            </div>

                            <div className="field-group">
                                <label htmlFor="reason" className="field-label">
                                    Reason for absence
                                </label>

                                <textarea
                                    id="reason"
                                    name="reason"
                                    value={formData.reason}
                                    onChange={handleChange}
                                    required
                                    placeholder="Please provide details..."
                                    rows={6}
                                    className="field-textarea"
                                />

                                <div style={{ marginTop: '10px' }}>
                                    <input
                                        id="image"
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                                        hidden
                                    />

                                    <label
                                        htmlFor="image"
                                        title="Upload image"
                                        style={{
                                            cursor: "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: "8px",
                                        }}
                                    >
                                        <img
                                            src="/upload-icon.png"
                                            alt="Upload"
                                            style={{
                                                width: "24px",
                                                height: "24px",
                                            }}
                                        />
                                    </label>
                                </div>
                            </div>

                            {imageFile && (
                                <div className="subtle-card" style={{ marginBottom: '4px' }}>
                                    <p className="eyebrow" style={{ marginBottom: '6px' }}>
                                        Uploaded image
                                    </p>

                                    <p className="section-copy" style={{ margin: 0 }}>
                                        {imageFile.name}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() => setImageFile(null)}
                                        className="field-help"
                                        style={{
                                            marginTop: '10px',
                                            border: 'none',
                                            background: 'transparent',
                                            padding: 0,
                                            cursor: 'pointer',
                                        }}
                                    >
                                        Remove image
                                    </button>
                                </div>
                            )}

                            <button type="submit" disabled={submitting} className="btn button-full">
                                {submitting ? 'Submitting...' : 'Submit Absence'}
                            </button>

                        </form>
                    </section>

                    <aside className="panel">
                        <div className="panel-header">
                            <div>
                                <p className="eyebrow">History</p>
                                <h2 className="section-title">Your excused absences</h2>
                            </div>
                        </div>

                        {absencesLoading ? (
                            <div className="subtle-card">
                                <p className="section-copy">Loading your absences...</p>
                            </div>
                        ) : absencesError ? (
                            <div className="message-error">{absencesError}</div>
                        ) : absences.length === 0 ? (
                            <div className="empty-state">No excused absences have been submitted yet.</div>
                        ) : (
                            <div className="list-stack">
                                {absences.map((absence) => (
                                    <div key={absence.id} className="subtle-card">
                                        <div className="panel-header" style={{ marginBottom: '16px' }}>
                                            <div>
                                                <p className="eyebrow" style={{ marginBottom: '4px' }}>
                                                    Status
                                                </p>
                                                <p>
                                                    <strong>{absence.status || 'PENDING'}</strong>
                                                </p>
                                            </div>

                                            <div style={{ textAlign: 'right' }}>
                                                <p className="eyebrow" style={{ marginBottom: '4px' }}>
                                                    Submitted
                                                </p>
                                                <p>
                                                    <strong>
                                                        {absence.submitted_at
                                                            ? formatAbsenceDate(absence.submitted_at)
                                                            : 'N/A'}
                                                    </strong>
                                                </p>
                                            </div>
                                        </div>

                                        {absence.event_id && eventsMap[absence.event_id] && (
                                            <p className="field-label" style={{ marginBottom: '8px' }}>
                                                {eventsMap[absence.event_id].name} {eventsMap[absence.event_id].is_mandatory ? '(Mandatory)' : '(Optional)'} —{' '}
                                                {new Date(eventsMap[absence.event_id].date).toLocaleDateString('en-US', {
                                                    timeZone: 'America/Chicago',
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </p>
                                        )}

                                        <div className="message">
                                            {absence.reason || 'No reason provided.'}
                                        </div>

                                        {absence.reviewed_at && (
                                            <p className="field-help" style={{ marginTop: '14px' }}>
                                                Reviewed on {formatAbsenceDate(absence.reviewed_at)}
                                            </p>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </aside>
                </div>
            </div>
        </div>
    );
}