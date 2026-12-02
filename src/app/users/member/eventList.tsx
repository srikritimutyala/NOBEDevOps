'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { createClient } from '@/app/utils/supabase/client';

import { useAuth } from '../authprovider';
import { getMemberStrikes, updateMemberProfile } from './actions';
import LogoutButton from '../login/logout';
import { isNewMemberMandatory, getEventPointsForMember } from '@/app/utils/eventPoints';
import HolidayLogo from '@/app/components/HolidayLogo';
import SeasonalBadge from '@/app/components/SeasonalBadge';
import {
  BellIcon,
  BriefcaseIcon,
  CalendarMiniIcon,
  EventCategoryIcon,
  GiftIcon,
  HollyIcon,
  OrnamentIcon,
} from '@/app/components/HolidayIcons';

interface Event {
  id: string;
  name: string;
  event_type: string;
  dresscode?: string;
  date: string;
  points: number;
  is_mandatory: boolean;
  location?: string;
  description?: string;
}

interface Strike {
  id: string;
  event_id: string | null;
  strike_type: string;
  reason: string;
  source: string;
  status: string;
  admin_note: string | null;
  created_at: string | null;
}

const EVENT_TYPE_CONFIG: Record<string, { label: string; color: string; borderColor: string }> = {
  PROFESSIONAL: { label: 'Professional', color: '#EFF6FF', borderColor: '#0369A1' },
  SOCIAL: { label: 'Social', color: '#FFF1F2', borderColor: '#9F1239' },
  SERVICE: { label: 'Service', color: '#F0FDF4', borderColor: '#166534' },
  'SERVICE / PHILANTHROPY': { label: 'Service', color: '#F0FDF4', borderColor: '#166534' },
  GENERAL_MEETING: { label: 'General Meeting', color: '#F8FAFC', borderColor: '#334155' },
  MANDATORY: { label: 'Mandatory', color: '#FEF2F2', borderColor: '#B91C1C' },
  OTHER_MANDATORY: { label: 'Mandatory', color: '#FEF2F2', borderColor: '#B91C1C' },
  GOOGLE_CALENDAR: { label: 'Google Calendar', color: '#F0F9FF', borderColor: '#0284C7' },
  PROJECT_MEETING: { label: 'Project Meeting', color: '#FFF1F2', borderColor: '#BE123C' },
  NEW_MEMBER_WORKSHOP: { label: 'New Member Workshop', color: '#EEF6FC', borderColor: '#075985' },
};

const FILTER_CONFIG: Record<string, { label: string; color: string; borderColor: string }> = {
  MANDATORY: { label: 'Mandatory', color: '#FEF2F2', borderColor: '#B91C1C' },
  SOCIAL: { label: 'Social', color: '#FFF1F2', borderColor: '#9F1239' },
  SERVICE: { label: 'Service', color: '#F0FDF4', borderColor: '#166534' },
  PROFESSIONAL: { label: 'Professional', color: '#EFF6FF', borderColor: '#0369A1' },
  OTHER: { label: 'Other', color: '#F8FAFC', borderColor: '#475569' },
};

const FILTER_KEYS = Object.keys(FILTER_CONFIG);

function eventMatchesFilter(event: Event, selected: Set<string>): boolean {
  if (selected.size === 0) return false;
  if (selected.size === FILTER_KEYS.length) return true;

  const norm = (event.event_type || '').toUpperCase().trim();
  const isMandatory = Boolean(event.is_mandatory || norm === 'MANDATORY' || norm === 'OTHER_MANDATORY');

  if (isMandatory && selected.has('MANDATORY')) return true;
  if (norm === 'SOCIAL' && selected.has('SOCIAL')) return true;
  if ((norm === 'SERVICE' || norm === 'SERVICE / PHILANTHROPY' || norm === 'SERVICE/PHILANTHROPY') && selected.has('SERVICE')) return true;
  if (norm === 'PROFESSIONAL' && selected.has('PROFESSIONAL')) return true;

  const isCoreCategory = norm === 'SOCIAL' || norm === 'SERVICE' || norm === 'SERVICE / PHILANTHROPY' || norm === 'SERVICE/PHILANTHROPY' || norm === 'PROFESSIONAL' || isMandatory;
  if (!isCoreCategory && selected.has('OTHER')) return true;

  return false;
}

interface MemberProfile {
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  year: string | null;
  college: string | null;
  major: string | null;
  committee: string | null;
  social_points: number | null;
  professional_points: number | null;
  service_points: number | null;
  strikes: number | null;
  auth_id: string | null;
  is_PM?: boolean | null;
  is_new_member?: boolean | null;
  role?: string | null;
}

export default function EventList() {
  const { session } = useAuth();
  const [nobeEvents, setNobeEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [member, setMember] = useState<MemberProfile | null>(null);
  const [memberLoading, setMemberLoading] = useState(true);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [authId, setAuthId] = useState<string | null>(null);
  const [displayMonth, setDisplayMonth] = useState(new Date());
  const [googleEvents, setGoogleEvents] = useState<Event[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<Set<string>>(new Set(FILTER_KEYS));
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [addedEvents, setAddedEvents] = useState<Set<string>>(new Set());
  const [mounted, setMounted] = useState(false);
  const [strikes, setStrikes] = useState<Strike[]>([]);
  const [viewMode, setViewMode] = useState<"CALENDAR" | "LIST">("CALENDAR");
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ first_name: '', last_name: '', year: '', college: '', major: '', committee: '' });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState(false);


  useEffect(() => {
    setMounted(true);
  }, []);

  const pathname = usePathname();
  const currentPath = pathname?.replace(/\/$/, '') || '';

  useEffect(() => {
    const fetchGoogleEvents = async () => {
      try {
        const res = await fetch('/api/gcal-personal/events');

        if (!res.ok) return;

        const data = await res.json();
        setGoogleEvents(data.events || []);
      } catch {
        // user may not have connected Google yet
      }
    };

    fetchGoogleEvents();
  }, []);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const supabase = createClient();


        const { data, error: fetchError } = await supabase
          .from('events')
          .select('*')
          .order('date', { ascending: false });

        if (fetchError) throw fetchError;
        setNobeEvents(data || []);
        setLoading(false);

        fetch('/api/gcal-club/sync', { method: 'POST' })
          .then(() => supabase.from('events').select('*').order('date', { ascending: false }))
          .then(({ data: fresh }) => {
            if (fresh) setNobeEvents(fresh);
          })
          .catch(() => {});
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch events');
        setLoading(false);
      }
    };

    fetchEvents();
  }, []);

  useEffect(() => {
    const fetchMember = async () => {
      if (!session?.user?.id) {
        setMemberLoading(false);
        setMemberError('No session found');
        return;
      }

      setAuthId(session.user.id);
      setMemberLoading(true);

      const supabase = createClient();


      let rawData: any = null;
      let rawError: any = null;

      const res = await supabase
        .from('People')
        .select(
          'name, first_name, last_name, year, college, major, committee, social_points, professional_points, service_points, strikes, auth_id, is_PM, role, is_new_member'
        )
        .eq('auth_id', session.user.id)
        .single();

      rawData = res.data;
      rawError = res.error;

      if (rawError && rawError.message?.includes('is_new_member')) {
        const retry = await supabase
          .from('People')
          .select(
            'name, first_name, last_name, year, college, major, committee, social_points, professional_points, service_points, strikes, auth_id, is_PM, role'
          )
          .eq('auth_id', session.user.id)
          .single();
        rawData = retry.data;
        rawError = retry.error;
      }

      if (rawError || !rawData) {
        setMemberError(rawError?.message || "Failed to load member profile.");
        setMember(null);
        setStrikes([]);
      } else {
        setMember(rawData as MemberProfile);
        setProfileForm({
          first_name: rawData.first_name ?? '',
          last_name: rawData.last_name ?? '',
          year: rawData.year ?? '',
          college: rawData.college ?? '',
          major: rawData.major ?? '',
          committee: rawData.committee ?? '',
        });

        try {
          const strikeData = await getMemberStrikes();
          setStrikes(strikeData || []);
        } catch (err) {
          console.error('Failed to fetch strikes:', err);
          setStrikes([]);
        }
      }

      setMemberLoading(false);
    };

    if (session) {
      fetchMember();
    }
  }, [session]);

  const toggleFilter = (key: string) => {
    const newFilters = new Set(selectedFilters);
    if (newFilters.has(key)) {
      newFilters.delete(key);
    } else {
      newFilters.add(key);
    }
    setSelectedFilters(newFilters);
  };

  const toggleAllFilters = () => {
    if (selectedFilters.size === FILTER_KEYS.length) {
      setSelectedFilters(new Set());
    } else {
      setSelectedFilters(new Set(FILTER_KEYS));
    }
  };

  const hasTimeConflict = (event1: Event, event2: Event): boolean => {
    if (
      event1.event_type === event2.event_type ||
      (event1.event_type !== 'GOOGLE_CALENDAR' && event2.event_type !== 'GOOGLE_CALENDAR')
    ) {
      return false;
    }

    const date1 = new Date(event1.date);
    const date2 = new Date(event2.date);

    if (date1.toDateString() !== date2.toDateString()) {
      return false;
    }

    const event1End = new Date(date1.getTime() + 60 * 60 * 1000);
    const event2End = new Date(date2.getTime() + 60 * 60 * 1000);

    return date1 < event2End && date2 < event1End;
  };

  const addEventToGoogleCalendar = async (event: Event) => {
    try {
      setAddedEvents((prev) => new Set(prev).add(event.id));

      const res = await fetch('/api/gcal-personal/add-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event }),
      });

      if (!res.ok) {
        throw new Error('Failed to add event');
      }

      alert('Added to Google Calendar!');
    } catch {
      alert('Could not add event to Google Calendar.');
    }
  };

  const events = useMemo(() => {
    const nobeEventKeys = new Set(
      nobeEvents.map((e) => `${e.name}|${new Date(e.date).toDateString()}`)
    );

    const combined = [
      ...nobeEvents,
      ...googleEvents.filter((gEvent) => {
        const eventKey = `${gEvent.name}|${new Date(gEvent.date).toDateString()}`;
        return !nobeEventKeys.has(eventKey);
      }),
    ];

    return combined.filter((event) => eventMatchesFilter(event, selectedFilters));
  }, [nobeEvents, googleEvents, selectedFilters]);

  const monthEvents = useMemo(() => {
    return events.filter(event => {
      const d = new Date(event.date);
      return d.getFullYear() === displayMonth.getFullYear() && d.getMonth() === displayMonth.getMonth();
    }).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [events, displayMonth]);

  const eventConflicts = useMemo(() => {
    const conflicts = new Map<string, boolean>();

    events.forEach((event) => {
      const hasConflict = events.some((otherEvent) => event.id !== otherEvent.id && hasTimeConflict(event, otherEvent));
      conflicts.set(event.id, hasConflict);
    });

    return conflicts;
  }, [events]);

  const eventDateKey = (date: Date) =>
    `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;

  const eventsByDate = useMemo(
    () =>
      events.reduce<Record<string, Event[]>>((acc, event) => {
        const eventDate = new Date(event.date);
        const key = eventDateKey(eventDate);
        if (!acc[key]) acc[key] = [];
        acc[key].push(event);
        return acc;
      }, {}),
    [events]
  );

  const monthStart = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), 1);
  const firstDayOfCalendar = new Date(monthStart);
  firstDayOfCalendar.setDate(monthStart.getDate() - monthStart.getDay());

  const calendarDays = useMemo(
    () =>
      Array.from({ length: 42 }, (_, index) => {
        const date = new Date(firstDayOfCalendar);
        date.setDate(firstDayOfCalendar.getDate() + index);
        return date;
      }),
    [firstDayOfCalendar]
  );

  const upcomingEvents = useMemo(() => {
    const now = Date.now();
    return events
      .filter((event) => new Date(event.date).getTime() >= now)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(0, 4);
  }, [events]);

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date();

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const changeMonth = (offset: number) => {
    setDisplayMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  if (loading) {
    return (
      <div className="app-shell">
        <div className="page-frame">
          <div className="panel">
            <p className="section-copy">Loading events...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="app-shell">
        <div className="page-frame">
          <div className="message-error">Error: {error}</div>
        </div>
      </div>
    );
  }

  const totalPoints =
    (member?.social_points ?? 0) +
    (member?.professional_points ?? 0) +
    (member?.service_points ?? 0);

  const isAdmin = member?.role?.toUpperCase() === "ADMIN";
  const isPM = Boolean(member?.is_PM);
  const profGoal = isPM ? 4 : 5;
  const pooledGoal = isPM ? 4 : 5;
  const totalGoal = isPM ? 8 : 10;

  const monthEventCount = calendarDays.reduce((count, date) => {
    if (date.getMonth() !== displayMonth.getMonth()) {
      return count;
    }

    return count + (eventsByDate[eventDateKey(date)]?.length ?? 0);
  }, 0);

  return (
    <div className="app-shell">
      <div className="page-frame page-stack">
        <section className="hero-card">
          <div className="page-header">
            <div>
              <div className="pill-nav">
                <span className={currentPath === '/users/member' ? 'pill-link-active' : 'pill-link'}>
                  Event Calendar
                </span>
                <Link href="/users/member/absence" className="pill-link">
                  Absence Form
                </Link>
              </div>
              <div className="flex items-center gap-3" style={{ marginTop: '20px' }}>
                <HolidayLogo size={48} />
                <div>
                  <div className="flex items-center gap-2" style={{ marginBottom: "2px" }}>
                    <p className="eyebrow" style={{ margin: 0 }}>NOBE Illinois Member Portal</p>
                    <SeasonalBadge />
                  </div>
                  <h1 className="page-title" style={{ fontSize: "1.75rem", margin: 0 }}>
                    {member?.name ? `${member.name.split(' ')[0]}'s schedule` : 'Your event schedule'}
                  </h1>
                </div>
              </div>
              <p className="page-subtitle" style={{ marginTop: "8px" }}>View events, track your points, and submit absence forms for Winter 2026.</p>
            </div>
            <div className="action-row">
              <LogoutButton />
            </div>
          </div>
        </section>

        <div className="surface-grid auto-cards">
          <section className="panel member-summary-card">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Points</p>
                <h2 className="section-title">Your stats</h2>
              </div>
            </div>

            {memberLoading ? (
              <div className="subtle-card">
                <p className="section-copy">Loading stats...</p>
              </div>
            ) : member ? (
              <div className="page-stack">
                <div className="stat-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p className="stat-label">{isAdmin ? "Admin Account" : "Total points"}</p>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      {isAdmin ? (
                        <span style={{ fontSize: '10px', background: '#eef6fc', color: '#075985', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                          OFFICER / EXEMPT
                        </span>
                      ) : (
                        <>
                          {isPM && (
                            <span style={{ fontSize: '10px', background: '#eef6fc', color: '#075985', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                              PM (4+4 Goal)
                            </span>
                          )}
                          {member.is_new_member && (
                            <span style={{ fontSize: '10px', background: '#f0fdf4', color: '#166534', padding: '2px 8px', borderRadius: '9999px', fontWeight: 700 }}>
                              NEW MEMBER
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <p className="stat-value">
                    {totalPoints}{" "}
                    <span style={{ fontSize: '1rem', color: 'var(--muted)', fontWeight: 500 }}>
                      {isAdmin ? "pts (Exempt from points & strikes)" : `/ ${totalGoal} pts`}
                    </span>
                  </p>
                </div>

                {!isAdmin && (strikes.length > 0 || Boolean(member.strikes)) ? (
                  <div className="stat-card" style={{ backgroundColor: 'rgba(239, 83, 80, 0.1)', borderColor: '#EF5350' }}>
                    <p className="stat-label" style={{ color: '#D32F2F' }}>Strikes</p>
                    <p className="stat-value" style={{ color: '#D32F2F' }}>{strikes.length || member.strikes || 0}</p>
                  </div>
                ) : null}

                <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
                  <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <p className="stat-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <BriefcaseIcon size={14} color="#0369a1" />
                        <span>Professional</span>
                      </p>
                      {isAdmin ? (
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#075985' }}>Exempt</span>
                      ) : (member.professional_points ?? 0) >= profGoal ? (
                        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--success)' }}>Met</span>
                      ) : null}
                    </div>
                    <p className="stat-value">
                      {member.professional_points ?? 0}
                      <span style={{ fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 500 }}>
                        {isAdmin ? " pts" : ` / ${profGoal} pts`}
                      </span>
                    </p>
                  </div>
                  <div className="stat-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <p className="stat-label" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <GiftIcon size={14} color="#be123c" />
                        <span>Service &amp; Social</span>
                      </p>
                      {isAdmin ? (
                        <span style={{ fontSize: '10px', fontWeight: 700, color: '#075985' }}>Exempt</span>
                      ) : ((member.service_points ?? 0) + (member.social_points ?? 0)) >= pooledGoal ? (
                        <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--success)' }}>Met</span>
                      ) : null}
                    </div>
                    <p className="stat-value">
                      {(member.service_points ?? 0) + (member.social_points ?? 0)}
                      <span style={{ fontSize: '0.85rem', color: 'var(--muted)', fontWeight: 500 }}>
                        {isAdmin ? " pts" : ` / ${pooledGoal} pts`}
                      </span>
                    </p>
                    <p style={{ fontSize: '0.72rem', color: 'var(--muted)', marginTop: '4px' }}>
                      {member.service_points ?? 0} Service · {member.social_points ?? 0} Social
                    </p>
                  </div>
                </div>

                <div className="subtle-card list-stack">
                  <div className="metric-pair">
                    <span>Email</span>
                    <span>{session?.user?.email || 'N/A'}</span>
                  </div>
                  <div className="metric-pair">
                    <span>Year</span>
                    <span>{member.year || 'N/A'}</span>
                  </div>
                  <div className="metric-pair">
                    <span>College</span>
                    <span>{member.college || 'N/A'}</span>
                  </div>
                  <div className="metric-pair">
                    <span>Major</span>
                    <span>{member.major || 'N/A'}</span>
                  </div>
                  <div className="metric-pair">
                    <span>Committee</span>
                    <span>{member.committee || 'N/A'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: '100%', minHeight: '36px', padding: '0 12px', fontSize: '0.85rem', fontWeight: 700 }}
                  onClick={() => { setEditingProfile(v => !v); setProfileError(null); setProfileSuccess(false); }}
                >
                  {editingProfile ? 'Cancel' : 'Edit profile'}
                </button>

                {editingProfile && (
                  <form
                    className="p-3.5 bg-slate-50/90 border border-slate-200/80 rounded-2xl space-y-2.5 mt-2.5 transition-all shadow-2xs"
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setProfileSaving(true);
                      setProfileError(null);
                      setProfileSuccess(false);
                      const { error } = await updateMemberProfile(profileForm);
                      setProfileSaving(false);
                      if (error) {
                        setProfileError(error);
                      } else {
                        setProfileSuccess(true);
                        setEditingProfile(false);
                        setMember(prev => prev ? {
                          ...prev,
                          first_name: profileForm.first_name,
                          last_name: profileForm.last_name,
                          name: `${profileForm.first_name} ${profileForm.last_name}`,
                          year: profileForm.year,
                          college: profileForm.college,
                          major: profileForm.major,
                          committee: profileForm.committee,
                        } : prev);
                      }
                    }}
                  >
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">First Name</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.first_name}
                          onChange={e => setProfileForm(f => ({ ...f, first_name: e.target.value }))}
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Last Name</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.last_name}
                          onChange={e => setProfileForm(f => ({ ...f, last_name: e.target.value }))}
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Year</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.year}
                          onChange={e => setProfileForm(f => ({ ...f, year: e.target.value }))}
                          placeholder="e.g. Junior"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Committee</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.committee}
                          onChange={e => setProfileForm(f => ({ ...f, committee: e.target.value }))}
                          placeholder="e.g. Product development, Technology, Consulting"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">College</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.college}
                          onChange={e => setProfileForm(f => ({ ...f, college: e.target.value }))}
                          placeholder="e.g. Grainger"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">Major</label>
                        <input
                          type="text"
                          className="w-full bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 focus:outline-hidden focus:border-rose-400 transition-colors"
                          value={profileForm.major}
                          onChange={e => setProfileForm(f => ({ ...f, major: e.target.value }))}
                          placeholder="e.g. Computer Science"
                        />
                      </div>
                    </div>

                    {profileError && <div className="message-error text-xs p-2">{profileError}</div>}

                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingProfile(false)}
                        className="flex-1 py-1.5 text-xs font-bold text-slate-600 bg-slate-200/80 hover:bg-slate-300 rounded-xl transition-colors cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="flex-1 py-1.5 text-xs font-semibold text-white bg-[#be123c] hover:bg-[#9f1239] rounded-[12px] transition-colors cursor-pointer disabled:opacity-50"
                        disabled={profileSaving}
                      >
                        {profileSaving ? 'Saving...' : 'Save changes'}
                      </button>
                    </div>
                  </form>
                )}

                {profileSuccess && (
                  <div className="message-success">Profile updated!</div>
                )}
              </div>
            ) : (
              <div className="message-error">
                {memberError ? `Unable to load stats: ${memberError}` : `No member stats available. Auth ID: ${authId || 'Unknown'}`}
              </div>
            )}
          </section>

          <section className="panel member-upcoming-card">
            <div className="panel-header">
              <div>
                <p className="eyebrow">Upcoming</p>
                <h2 className="section-title">Next events</h2>
              </div>
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="empty-state">No upcoming events are scheduled right now.</div>
            ) : (
              <div className="list-stack">
                {upcomingEvents.map((event) => {
                  const config = EVENT_TYPE_CONFIG[event.event_type] || {
                    color: '#757575',
                    borderColor: '#616161',
                    label: event.event_type.replaceAll('_', ' '),
                  };
                  const isGCal = event.event_type === 'GOOGLE_CALENDAR';
                  const isNewMandatory = Boolean(member?.is_new_member) && isNewMemberMandatory(event);
                  const effectivePts = getEventPointsForMember(event, member?.is_new_member);

                  const cardContent = (
                    <>
                      <div className="calendar-list-event-date">
                        <span>{formatEventDay(event.date)}</span>
                        <strong>{formatEventDayNumber(event.date)}</strong>
                      </div>
                      <div className="calendar-list-event-body" style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <strong>{event.name}</strong>
                          {event.event_type !== 'GOOGLE_CALENDAR' && eventConflicts.get(event.id) && (
                            <span title="Time conflict with another event" style={{ fontSize: '0.85rem', color: '#d97706', fontWeight: 'bold' }}>(Conflict)</span>
                          )}
                        </div>
                        <p className="section-copy">
                          {formatEventDate(event.date)} · {event.location || 'Location TBD'}
                          {event.dresscode && ` · ${event.dresscode}`}
                        </p>
                        <p className="field-help" style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                          <span style={{ color: config.borderColor, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <EventCategoryIcon eventType={event.event_type} isMandatory={event.is_mandatory} size={13} />
                            {config.label}
                          </span>
                          <span>·</span>
                          <span>{effectivePts} point{effectivePts === 1 ? '' : 's'}</span>
                          {event.is_mandatory ? (
                            <span style={{ backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', padding: '2px 8px', borderRadius: '9999px', fontSize: '10px', fontWeight: 700 }}>
                              Mandatory
                            </span>
                          ) : isNewMandatory ? (
                            <span style={{ backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', padding: '2px 8px', borderRadius: '9999px', fontSize: '10px', fontWeight: 700 }}>
                              Mandatory (New Members)
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </>
                  );

                  return (
                    <div
                      key={event.id}
                      className="calendar-list-event"
                      style={{
                        borderLeftColor: config.borderColor,
                        borderLeftWidth: '4px',
                        paddingLeft: '8px',
                        position: 'relative',
                        display: 'flex',
                        alignItems: 'stretch'
                      }}
                    >


                      {isGCal ? (
                        <div style={{ display: 'flex', flex: 1, gap: '8px' }}>{cardContent}</div>
                      ) : (
                        <Link
                          href={`/users/member/event-details?eventId=${event.id}`}
                          style={{ display: 'flex', flex: 1, gap: '8px', textDecoration: 'none', color: 'inherit' }}
                        >
                          {cardContent}
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{ marginTop: '32px' }}>
              <div className="panel-header">
                <div>
                  <p className="eyebrow">Strikes</p>
                  <h2 className="section-title">Your strikes</h2>
                </div>
              </div>

              {strikes.length === 0 ? (
                <div className="empty-state">You have no active strikes.</div>
              ) : (
                <div className="list-stack">
                  {strikes.map((strike) => (
                    <div
                      key={strike.id}
                      className="subtle-card"
                      style={{
                        borderLeft: '4px solid #D32F2F',
                        backgroundColor: 'rgba(239, 83, 80, 0.06)',
                      }}
                    >
                      <p style={{ fontWeight: 700, color: '#D32F2F', marginBottom: '6px' }}>
                        {strike.reason}
                      </p>
                      <p className="section-copy">Type: {formatStrikeLabel(strike.strike_type)}</p>
                      <p className="section-copy">Source: {formatStrikeLabel(strike.source)}</p>
                      <p className="section-copy">Issued: {formatMemberStrikeDate(strike.created_at)}</p>
                      {strike.admin_note ? (
                        <p className="section-copy">Note: {strike.admin_note}</p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <section className="panel calendar-panel">
          <div className="panel-header">
            <div>
              <p className="eyebrow">Calendar</p>
              <h2 className="section-title">
                {displayMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
              </h2>
              <p className="section-copy">
                {monthEventCount === 0
                  ? 'No events scheduled this month.'
                  : `${monthEventCount} scheduled event${monthEventCount === 1 ? '' : 's'} in this month.`}
              </p>
            </div>
            <div className="action-row">
              <button type="button" onClick={() => changeMonth(-1)} className="btn-secondary">
                Previous
              </button>
              <button type="button" onClick={() => setDisplayMonth(new Date())} className="btn-secondary">
                Today
              </button>
              <button type="button" onClick={() => changeMonth(1)} className="btn-secondary">
                Next
              </button>
            </div>
          </div>

          {/* View Mode Tabs */}
          <div style={{ display: "flex", gap: "6px", background: "var(--surface-alt)", padding: "4px", borderRadius: "12px", marginBottom: "16px", maxWidth: "280px" }}>
            <button
              type="button"
              onClick={() => setViewMode("CALENDAR")}
              style={{
                flex: 1,
                padding: "8px 12px",
                fontSize: "0.8rem",
                fontWeight: "700",
                borderRadius: "8px",
                border: "none",
                background: viewMode === "CALENDAR" ? "white" : "transparent",
                boxShadow: viewMode === "CALENDAR" ? "0 2px 6px rgba(0,0,0,0.05)" : "none",
                cursor: "pointer",
                color: "var(--foreground)"
              }}
            >
              Calendar
            </button>
            <button
              type="button"
              onClick={() => setViewMode("LIST")}
              style={{
                flex: 1,
                padding: "8px 12px",
                fontSize: "0.8rem",
                fontWeight: "700",
                borderRadius: "8px",
                border: "none",
                background: viewMode === "LIST" ? "white" : "transparent",
                boxShadow: viewMode === "LIST" ? "0 2px 6px rgba(0,0,0,0.05)" : "none",
                cursor: "pointer",
                color: "var(--foreground)"
              }}
            >
              Cards
            </button>
          </div>

          <div className="filter-section" style={{ marginBottom: '24px', padding: '16px', backgroundColor: 'var(--surface-alt)', borderRadius: 'var(--radius-subcard)', border: '1px solid var(--border)', position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0, color: 'var(--foreground)' }}>
                Event filters ({selectedFilters.size}/{FILTER_KEYS.length} selected)
              </p>
              <button
                type="button"
                onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                className="btn-secondary"
                style={{ minHeight: '36px', padding: '0 12px', fontSize: '0.8125rem' }}
              >
                {showFilterDropdown ? 'Hide Filters' : 'Filter Events'}
              </button>
            </div>

            {showFilterDropdown && (
              <div style={{ marginTop: '12px', padding: '16px', backgroundColor: '#ffffff', borderRadius: 'var(--radius-control)', border: '1px solid var(--border)' }}>
                <div style={{ marginBottom: '12px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={toggleAllFilters}
                    style={{
                      padding: '6px 12px',
                      fontSize: '12px',
                      backgroundColor: selectedFilters.size === FILTER_KEYS.length ? 'var(--accent)' : 'var(--surface-alt)',
                      color: selectedFilters.size === FILTER_KEYS.length ? '#ffffff' : 'var(--foreground)',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-control)',
                      cursor: 'pointer',
                      fontWeight: 600,
                    }}
                  >
                    {selectedFilters.size === FILTER_KEYS.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '8px' }}>
                  {FILTER_KEYS.map((key) => {
                    const config = FILTER_CONFIG[key];
                    const isSelected = selectedFilters.has(key);
                    return (
                      <label
                        key={key}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-control)',
                          backgroundColor: isSelected ? 'var(--surface-alt)' : '#ffffff',
                          border: '1px solid var(--border)',
                          cursor: 'pointer',
                          userSelect: 'none',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleFilter(key)}
                          style={{
                            marginRight: '8px',
                            cursor: 'pointer',
                            width: '16px',
                            height: '16px',
                            accentColor: 'var(--accent)',
                          }}
                        />
                        <span style={{ marginRight: '6px', display: 'inline-flex', alignItems: 'center' }}>
                          {key === 'MANDATORY' ? <BellIcon size={13} color="#b91c1c" /> :
                           key === 'SOCIAL' ? <GiftIcon size={13} color="#be123c" /> :
                           key === 'SERVICE' ? <HollyIcon size={13} /> :
                           key === 'PROFESSIONAL' ? <BriefcaseIcon size={13} color="#0369a1" /> :
                           <OrnamentIcon size={13} color="#b45309" />}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--foreground)' }}>
                          {config.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {viewMode === "CALENDAR" ? (
            <div className="calendar-compact">
              <div className="calendar-header">
                {weekDays.map((day) => (
                  <div key={day} className="calendar-header-cell">
                    {day}
                  </div>
                ))}
              </div>

              <div className="calendar-grid">
                {calendarDays.map((date) => {
                  const inMonth = date.getMonth() === displayMonth.getMonth();
                  const dateKey = eventDateKey(date);
                  const dayEvents = eventsByDate[dateKey] || [];
                  const isToday = mounted && isSameDay(date, today);

                  return (
                    <div
                      key={date.toISOString()}
                      className={[
                        'calendar-day',
                        !inMonth ? 'calendar-day-muted' : '',
                        isToday ? 'calendar-day-today' : '',
                      ].join(' ').trim()}
                    >
                      <div className="calendar-day-head">
                        <div className="calendar-day-meta">
                          <strong className="calendar-day-number">{date.getDate()}</strong>
                          <span className="calendar-day-label">
                            {date.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                        </div>
                        {isToday && <span className="today-pill">Today</span>}
                      </div>

                      <div className="calendar-events">
                        {dayEvents.length === 0 ? (
                          <p className="calendar-empty-copy">{inMonth ? 'Open day' : ''}</p>
                        ) : (
                          dayEvents.slice(0, 3).map((event) => {
                            const config = EVENT_TYPE_CONFIG[event.event_type] || {
                              color: '#757575',
                              borderColor: '#616161',
                            };
                            const isGCal = event.event_type === 'GOOGLE_CALENDAR';

                            if (isGCal) {
                              return (
                                <div
                                  key={event.id}
                                  className="calendar-event"
                                  style={{
                                    display: 'block',
                                    borderLeftColor: config.borderColor,
                                    borderLeftWidth: '4px',
                                    paddingLeft: '8px',
                                    opacity: 0.7,
                                    backgroundColor: '#fafafa',
                                    borderRadius: '4px',
                                    padding: '8px',
                                  }}
                                >
                                  <div className="calendar-event-topline">
                                    <div className="calendar-event-time">
                                      {new Date(event.date).toLocaleTimeString('en-US', {
                                        hour: 'numeric',
                                        minute: '2-digit',
                                      })}
                                    </div>
                                  </div>
                                  <div className="calendar-event-name" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                    <CalendarMiniIcon size={11} color="#0284c7" />
                                    <span>{event.name}</span>
                                  </div>
                                  <div className="calendar-event-meta">
                                    <span>{event.location || 'TBD'}</span>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <Link
                                key={event.id}
                                href={`/users/member/event-details?eventId=${event.id}`}
                                className="calendar-event"
                                title={`View details for ${event.name}`}
                                style={{
                                  display: 'block',
                                  textDecoration: 'none',
                                  borderLeftColor: config.borderColor,
                                  borderLeftWidth: '4px',
                                  paddingLeft: '8px',
                                  cursor: 'pointer',
                                }}
                              >
                                <div className="calendar-event-topline">
                                  <div className="calendar-event-time">
                                    {new Date(event.date).toLocaleTimeString('en-US', {
                                      hour: 'numeric',
                                      minute: '2-digit',
                                    })}
                                  </div>
                                  {event.is_mandatory ? (
                                    <span className="calendar-event-chip" style={{ backgroundColor: '#fef2f2', color: '#b91c1c', border: '1px solid #fecaca', fontSize: '8px', padding: '1px 6px' }}>
                                      Mandatory
                                    </span>
                                  ) : (Boolean(member?.is_new_member) && isNewMemberMandatory(event)) ? (
                                    <span className="calendar-event-chip" style={{ backgroundColor: '#fffbeb', color: '#b45309', border: '1px solid #fde68a', fontSize: '8px', padding: '1px 6px' }}>
                                      Mandatory (New)
                                    </span>
                                  ) : null}
                                </div>
                                <div className="calendar-event-name" style={{ display: 'flex', alignItems: 'center', gap: '5px', color: 'var(--foreground)' }}>
                                  <EventCategoryIcon eventType={event.event_type} isMandatory={event.is_mandatory} size={11} />
                                  <span>{event.name}</span>
                                  {eventConflicts.get(event.id) && (
                                    <span title="Time conflict with another event" style={{ fontSize: '0.75rem', color: '#d97706', fontWeight: 'bold' }}>(Conflict)</span>
                                  )}
                                </div>
                                <div className="calendar-event-meta">
                                  <span>{event.location || 'TBD'}</span>
                                  <span>{getEventPointsForMember(event, member?.is_new_member)} pt</span>
                                </div>
                              </Link>
                            );
                          })
                        )}
                        {dayEvents.length > 3 && (
                          <p className="calendar-more-pill">+{dayEvents.length - 3} more</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div style={{ maxHeight: "490px", overflowY: "auto", paddingRight: "6px", marginTop: "16px" }} className="scroll-viewport-cards">
              <style jsx>{`
                .scroll-viewport-cards::-webkit-scrollbar {
                  width: 5px;
                }
                .scroll-viewport-cards::-webkit-scrollbar-track {
                  background: transparent;
                }
                .scroll-viewport-cards::-webkit-scrollbar-thumb {
                  background: var(--border);
                  border-radius: 8px;
                }
              `}</style>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px", padding: "2px" }}>
                {monthEvents.length === 0 ? (
                  <div style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px", color: "var(--muted)", background: "rgba(0,0,0,0.02)", borderRadius: "16px", border: "1px dashed var(--border)" }}>
                    No events scheduled for this month.
                  </div>
                ) : (
                  monthEvents.map((event) => {
                    const config = EVENT_TYPE_CONFIG[event.event_type] || {
                      color: '#757575',
                      borderColor: '#616161',
                      label: event.event_type.replaceAll('_', ' '),
                    };
                    const isGCal = event.event_type === 'GOOGLE_CALENDAR';
                    const isNewMandatory = Boolean(member?.is_new_member) && isNewMemberMandatory(event);
                    const effectivePts = getEventPointsForMember(event, member?.is_new_member);
                    const eventDate = new Date(event.date);
                    const isUpcoming = eventDate >= new Date();

                    const cardContent = (
                      <div
                        style={{
                          padding: "20px",
                          borderRadius: "var(--radius-subcard)",
                          border: "1px solid var(--border)",
                          borderLeft: `4px solid ${config.borderColor}`,
                          background: "white",
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                          height: "100%",
                          position: "relative",
                          boxShadow: "var(--shadow-sm)"
                        }}
                      >
                        {/* Status Badges */}
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                          {isUpcoming ? (
                            <span style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: "9999px", background: "#f0fdf4", color: "var(--success)", fontWeight: "700" }}>Upcoming</span>
                          ) : (
                            <span style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: "9999px", background: "var(--surface-alt)", color: "var(--muted)", fontWeight: "700" }}>Completed</span>
                          )}
                          {event.is_mandatory ? (
                            <span style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: "9999px", background: "#fef2f2", color: "var(--danger)", fontWeight: "700" }}>Mandatory</span>
                          ) : isNewMandatory ? (
                            <span style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: "9999px", background: "#fffbeb", color: "#b45309", fontWeight: "700" }}>Mandatory (New Members)</span>
                          ) : null}
                        </div>

                        <strong style={{ fontSize: "1.05rem", color: "var(--foreground)", display: "flex", alignItems: "center", gap: "6px", lineHeight: "1.3" }}>
                          {event.name}
                          {!isGCal && eventConflicts.get(event.id) && (
                            <span title="Time conflict with another event" style={{ fontSize: '0.85rem', color: '#b45309', fontWeight: 'bold' }}>(Conflict)</span>
                          )}
                        </strong>

                        <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
                          {formatEventDate(event.date)}
                        </p>
                        {event.location && (
                          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
                            {event.location}
                          </p>
                        )}

                        <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.8rem", fontWeight: "600", color: "var(--muted)" }}>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <EventCategoryIcon eventType={event.event_type} isMandatory={event.is_mandatory} size={13} />
                            <span>{config.label}</span>
                          </span>
                          <span>{effectivePts} pt{effectivePts === 1 ? '' : 's'}</span>
                        </div>
                      </div>
                    );

                    if (isGCal) {
                      return <div key={event.id}>{cardContent}</div>;
                    }

                    return (
                      <Link
                        key={event.id}
                        href={`/users/member/event-details?eventId=${event.id}`}
                        style={{ textDecoration: "none", color: "inherit", display: "block" }}
                      >
                        {cardContent}
                      </Link>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </section>

        {events.length === 0 && (
          <div className="empty-state">No events are available for the calendar yet.</div>
        )}
      </div>
    </div>
  );
}

function formatEventDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatEventDay(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '--';

  return date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
}

function formatEventDayNumber(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '--';

  return String(date.getDate());
}

function formatStrikeLabel(value: string | null) {
  if (!value) return 'Unknown';

  return value
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatMemberStrikeDate(value: string | null) {
  if (!value) return 'Unknown date';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Unknown date';

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}