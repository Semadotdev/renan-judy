import { useEffect, useMemo, useState } from 'react';
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, RefreshCw, Search } from 'lucide-react';
import { weddingDb } from '../lib/firebase';

type Attending = 'yes' | 'no';
type Visibility = 'public' | 'private';

const PAGE_SIZE = 10;

interface RsvpRecord {
  id: string;
  name: string;
  attending: Attending;
  guests: number;
  message: string;
  submittedAt: string;
}

interface WishRecord {
  id: string;
  name: string;
  location: string;
  message: string;
  visibility: Visibility;
  submittedAt: string;
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function normalizeRsvp(doc: { id: string; data: () => Record<string, unknown> }): RsvpRecord {
  const data = doc.data();
  return {
    id: doc.id,
    name: stringValue(data.name) || '—',
    attending: data.attending === 'yes' ? 'yes' : 'no',
    guests: typeof data.guests === 'number' ? data.guests : 0,
    message: stringValue(data.message),
    submittedAt: stringValue(data.submittedAt),
  };
}

function normalizeWish(doc: { id: string; data: () => Record<string, unknown> }): WishRecord {
  const data = doc.data();
  return {
    id: doc.id,
    name: stringValue(data.name) || '—',
    location: stringValue(data.location),
    message: stringValue(data.message),
    visibility: data.visibility === 'private' ? 'private' : 'public',
    submittedAt: stringValue(data.submittedAt),
  };
}

function formatTimestamp(iso: string): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

function csvCell(value: string | number): string {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const csv = [headers, ...rows]
    .map((row) => row.map(csvCell).join(','))
    .join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function Pagination({
  label,
  page,
  pageCount,
  total,
  onPageChange,
}: {
  label: string;
  page: number;
  pageCount: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  return (
    <nav
      aria-label={label}
      className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-taupe/20 pt-5 font-sans text-[0.62rem] uppercase tracking-[0.16em] text-oat/75"
    >
      <p aria-live="polite">
        Showing {start}–{end} of {total}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <p>Page {page} of {pageCount}</p>
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="cinematic-link border-taupe/45 text-milk disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft size={14} strokeWidth={1.4} />
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          className="cinematic-link border-taupe/45 text-milk disabled:cursor-not-allowed disabled:opacity-35"
        >
          Next
          <ChevronRight size={14} strokeWidth={1.4} />
        </button>
      </div>
    </nav>
  );
}

function ExpandableText({
  text,
  limit = 140,
  className = '',
  buttonClassName = 'text-taupe hover:text-milk',
}: {
  text: string;
  limit?: number;
  className?: string;
  buttonClassName?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const normalized = text.trim();

  if (!normalized) return <span className={className}>—</span>;
  if (normalized.length <= limit) return <span className={className}>{normalized}</span>;

  return (
    <div className={className}>
      <span className="whitespace-pre-wrap break-words">
        {expanded ? normalized : `${normalized.slice(0, limit).trimEnd()}…`}
      </span>
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className={`mt-2 block font-sans text-[0.58rem] uppercase tracking-[0.16em] transition-colors ${buttonClassName}`}
      >
        {expanded ? 'See less' : 'See more'}
      </button>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border border-taupe/30 bg-charcoal/40 p-5">
      <p className="font-sans text-[0.56rem] uppercase tracking-[0.22em] text-taupe">{label}</p>
      <p className="mt-3 font-display text-4xl leading-none text-milk">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [rsvps, setRsvps] = useState<RsvpRecord[]>([]);
  const [wishes, setWishes] = useState<WishRecord[]>([]);
  const [rsvpsLoaded, setRsvpsLoaded] = useState(false);
  const [wishesLoaded, setWishesLoaded] = useState(false);
  const [error, setError] = useState('');
  const [rsvpSearch, setRsvpSearch] = useState('');
  const [wishSearch, setWishSearch] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | Visibility>('all');
  const [guestDrafts, setGuestDrafts] = useState<Record<string, string>>({});
  const [guestErrors, setGuestErrors] = useState<Record<string, string>>({});
  const [savingGuests, setSavingGuests] = useState<Record<string, boolean>>({});
  const [rsvpPage, setRsvpPage] = useState(1);
  const [wishPage, setWishPage] = useState(1);

  useEffect(() => {
    if (!weddingDb) {
      setError('Firebase is not configured yet. Add the VITE_FIREBASE_* values and redeploy.');
      setRsvpsLoaded(true);
      setWishesLoaded(true);
      return;
    }

    const unsubscribeRsvps = onSnapshot(
      query(collection(weddingDb, 'wedding_rsvps'), orderBy('submittedAt', 'desc')),
      (snapshot) => {
        setRsvps(snapshot.docs.map(normalizeRsvp));
        setRsvpsLoaded(true);
      },
      (err) => {
        console.warn('Admin RSVPs could not be loaded', err);
        setError('RSVPs could not be loaded. Check the Firestore rules and index setup.');
        setRsvpsLoaded(true);
      },
    );

    const unsubscribeWishes = onSnapshot(
      query(collection(weddingDb, 'wedding_wishes'), orderBy('submittedAt', 'desc')),
      (snapshot) => {
        setWishes(snapshot.docs.map(normalizeWish));
        setWishesLoaded(true);
      },
      (err) => {
        console.warn('Admin wishes could not be loaded', err);
        setError('Wishes could not be loaded. Check the Firestore rules and index setup.');
        setWishesLoaded(true);
      },
    );

    return () => {
      unsubscribeRsvps();
      unsubscribeWishes();
    };
  }, []);

  const summary = useMemo(() => {
    const attending = rsvps.filter((rsvp) => rsvp.attending === 'yes');
    return {
      responses: rsvps.length,
      guests: attending.reduce((total, rsvp) => total + rsvp.guests, 0),
      publicWishes: wishes.filter((wish) => wish.visibility === 'public').length,
      privateWishes: wishes.filter((wish) => wish.visibility === 'private').length,
    };
  }, [rsvps, wishes]);

  const filteredRsvps = useMemo(() => {
    const search = rsvpSearch.trim().toLowerCase();
    return rsvps.filter(
      (rsvp) =>
        !search ||
        rsvp.name.toLowerCase().includes(search) ||
        rsvp.message.toLowerCase().includes(search),
    );
  }, [rsvps, rsvpSearch]);

  const filteredWishes = useMemo(() => {
    const search = wishSearch.trim().toLowerCase();
    return wishes.filter(
      (wish) =>
        (visibilityFilter === 'all' || wish.visibility === visibilityFilter) &&
        (!search ||
          wish.name.toLowerCase().includes(search) ||
          wish.location.toLowerCase().includes(search) ||
          wish.message.toLowerCase().includes(search)),
    );
  }, [wishes, wishSearch, visibilityFilter]);

  const rsvpPageCount = Math.max(1, Math.ceil(filteredRsvps.length / PAGE_SIZE));
  const wishPageCount = Math.max(1, Math.ceil(filteredWishes.length / PAGE_SIZE));
  const currentRsvpPage = Math.min(rsvpPage, rsvpPageCount);
  const currentWishPage = Math.min(wishPage, wishPageCount);
  const paginatedRsvps = useMemo(
    () => filteredRsvps.slice((currentRsvpPage - 1) * PAGE_SIZE, currentRsvpPage * PAGE_SIZE),
    [filteredRsvps, currentRsvpPage],
  );
  const paginatedWishes = useMemo(
    () => filteredWishes.slice((currentWishPage - 1) * PAGE_SIZE, currentWishPage * PAGE_SIZE),
    [filteredWishes, currentWishPage],
  );

  useEffect(() => setRsvpPage(1), [rsvpSearch]);
  useEffect(() => setWishPage(1), [wishSearch, visibilityFilter]);
  useEffect(() => setRsvpPage((page) => Math.min(page, rsvpPageCount)), [rsvpPageCount]);
  useEffect(() => setWishPage((page) => Math.min(page, wishPageCount)), [wishPageCount]);

  const clearGuestDraft = (id: string) => {
    setGuestDrafts((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const clearGuestError = (id: string) => {
    setGuestErrors((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
  };

  const commitGuestCount = async (rsvp: RsvpRecord) => {
    const draft = guestDrafts[rsvp.id];
    if (draft === undefined || savingGuests[rsvp.id]) return;

    const value = Number(draft);
    if (!Number.isInteger(value) || value < 1 || value > 10) {
      setGuestErrors((current) => ({ ...current, [rsvp.id]: 'Enter 1–10.' }));
      clearGuestDraft(rsvp.id);
      return;
    }

    if (value === rsvp.guests) {
      clearGuestDraft(rsvp.id);
      clearGuestError(rsvp.id);
      return;
    }

    if (!weddingDb) {
      setGuestErrors((current) => ({ ...current, [rsvp.id]: 'Firebase is not configured.' }));
      clearGuestDraft(rsvp.id);
      return;
    }

    setSavingGuests((current) => ({ ...current, [rsvp.id]: true }));
    try {
      await updateDoc(doc(weddingDb, 'wedding_rsvps', rsvp.id), { guests: value });
      setRsvps((current) =>
        current.map((entry) => (entry.id === rsvp.id ? { ...entry, guests: value } : entry)),
      );
      clearGuestDraft(rsvp.id);
      clearGuestError(rsvp.id);
    } catch (err) {
      console.warn('Guest count could not be updated', err);
      setGuestErrors((current) => ({ ...current, [rsvp.id]: 'Could not save.' }));
      clearGuestDraft(rsvp.id);
    } finally {
      setSavingGuests((current) => {
        const next = { ...current };
        delete next[rsvp.id];
        return next;
      });
    }
  };

  const loading = !rsvpsLoaded || !wishesLoaded;

  const exportRsvps = () => {
    downloadCsv(
      'wedding-rsvps.csv',
      ['Name', 'Attending', 'Guests', 'Note', 'Submitted'],
      filteredRsvps.map((rsvp) => [
        rsvp.name,
        rsvp.attending === 'yes' ? 'Yes' : 'No',
        rsvp.guests,
        rsvp.message,
        formatTimestamp(rsvp.submittedAt),
      ]),
    );
  };

  const exportWishes = () => {
    downloadCsv(
      'wedding-wishes.csv',
      ['Name', 'From', 'Visibility', 'Message', 'Submitted'],
      filteredWishes.map((wish) => [
        wish.name,
        wish.location,
        wish.visibility,
        wish.message,
        formatTimestamp(wish.submittedAt),
      ]),
    );
  };

  return (
    <div className="min-h-screen bg-charcoal font-body text-milk">
      <header className="border-b border-taupe/25">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-5 px-5 py-6 sm:px-8">
          <div>
            <p className="eyebrow text-taupe">Judy &amp; Renan</p>
            <h1 className="mt-2 font-script font-semibold italic text-4xl leading-none sm:text-5xl">
              Wedding admin
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href="/" className="cinematic-link border-taupe/45 text-milk hover:bg-milk/5">
              <ArrowLeft size={14} strokeWidth={1.4} />
              Invitation
            </a>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="cinematic-link border-taupe/45 text-milk hover:bg-milk/5"
            >
              <RefreshCw size={14} strokeWidth={1.4} />
              Reload
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {error && (
          <div role="alert" className="border border-taupe/40 bg-oat/5 p-4 text-oat/90">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-10 text-oat/80">Loading wedding data...</p>
        ) : (
          <>
            <section aria-label="RSVP summary" className="grid gap-4 sm:grid-cols-2">
              <SummaryCard label="Total replies" value={summary.responses} />
              <SummaryCard label="Total guests" value={summary.guests} />
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              <SummaryCard label="Public wishes" value={summary.publicWishes} />
              <SummaryCard label="Private wishes" value={summary.privateWishes} />
            </section>

            <section className="mt-12 border border-taupe/30 p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-taupe">Replies</p>
                  <h2 className="mt-2 font-display text-2xl text-milk sm:text-3xl">RSVPs</h2>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative block">
                    <Search
                      size={14}
                      strokeWidth={1.4}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-taupe"
                    />
                    <input
                      type="search"
                      value={rsvpSearch}
                      onChange={(event) => setRsvpSearch(event.target.value)}
                      placeholder="Search replies"
                      className="field w-full py-2 pl-9 text-milk placeholder:text-milk/60 sm:w-56"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={exportRsvps}
                    className="cinematic-link border-taupe/45 text-milk hover:bg-milk/5"
                  >
                    <Download size={14} strokeWidth={1.4} />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left font-body">
                  <thead>
                    <tr className="border-b border-taupe/30 font-sans text-[0.56rem] uppercase tracking-[0.2em] text-taupe">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Attending</th>
                      <th className="py-3 pr-4">Guests</th>
                      <th className="py-3 pr-4">Note</th>
                      <th className="py-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRsvps.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-oat/75">
                          No RSVPs match this view.
                        </td>
                      </tr>
                    ) : (
                      paginatedRsvps.map((rsvp) => (
                        <tr key={rsvp.id} className="border-b border-taupe/15 last:border-0">
                          <td className="py-4 pr-4 align-top text-lg text-milk">{rsvp.name}</td>
                          <td className="py-4 pr-4 align-top text-oat/85">
                            {rsvp.attending === 'yes' ? 'Attending' : 'Declined'}
                          </td>
                          <td className="py-4 pr-4 align-top text-oat/85">
                            {rsvp.attending === 'yes' ? (
                              <div className="flex w-24 flex-col gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={10}
                                  value={guestDrafts[rsvp.id] ?? rsvp.guests}
                                  onChange={(event) =>
                                    setGuestDrafts((current) => ({
                                      ...current,
                                      [rsvp.id]: event.target.value,
                                    }))
                                  }
                                  onBlur={() => void commitGuestCount(rsvp)}
                                  onKeyDown={(event) => {
                                    if (event.key === 'Enter') event.currentTarget.blur();
                                  }}
                                  disabled={savingGuests[rsvp.id]}
                                  aria-label={`Guest count for ${rsvp.name}`}
                                  aria-invalid={Boolean(guestErrors[rsvp.id])}
                                  className="field w-20 px-2 py-1 text-center text-milk disabled:opacity-50"
                                />
                                {savingGuests[rsvp.id] && (
                                  <span className="text-[0.6rem] text-taupe">Saving...</span>
                                )}
                                {guestErrors[rsvp.id] && (
                                  <span className="text-[0.6rem] text-taupe">
                                    {guestErrors[rsvp.id]}
                                  </span>
                                )}
                              </div>
                            ) : (
                              0
                            )}
                          </td>
                          <td className="max-w-md py-4 pr-4 align-top text-oat/85">
                            <ExpandableText text={rsvp.message} />
                          </td>
                          <td className="py-4 align-top text-sm text-oat/70">
                            {formatTimestamp(rsvp.submittedAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                label="RSVP pages"
                page={currentRsvpPage}
                pageCount={rsvpPageCount}
                total={filteredRsvps.length}
                onPageChange={setRsvpPage}
              />
            </section>

            <section className="mt-10 border border-taupe/30 p-5 sm:p-7">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="eyebrow text-taupe">Postcards</p>
                  <h2 className="mt-2 font-display text-2xl text-milk sm:text-3xl">Wishes</h2>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <label className="relative block">
                    <Search
                      size={14}
                      strokeWidth={1.4}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-taupe"
                    />
                    <input
                      type="search"
                      value={wishSearch}
                      onChange={(event) => setWishSearch(event.target.value)}
                      placeholder="Search wishes"
                      className="field w-full py-2 pl-9 text-milk placeholder:text-milk/60 sm:w-56"
                    />
                  </label>
                  <select
                    value={visibilityFilter}
                    onChange={(event) => setVisibilityFilter(event.target.value as 'all' | Visibility)}
                    className="field w-full py-2 text-milk sm:w-40"
                    aria-label="Filter wishes by visibility"
                  >
                    <option value="all">All wishes</option>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                  <button
                    type="button"
                    onClick={exportWishes}
                    className="cinematic-link border-taupe/45 text-milk hover:bg-milk/5"
                  >
                    <Download size={14} strokeWidth={1.4} />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left font-body">
                  <thead>
                    <tr className="border-b border-taupe/30 font-sans text-[0.56rem] uppercase tracking-[0.2em] text-taupe">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">From</th>
                      <th className="py-3 pr-4">Visibility</th>
                      <th className="py-3 pr-4">Message</th>
                      <th className="py-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWishes.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-oat/75">
                          No wishes match this view.
                        </td>
                      </tr>
                    ) : (
                      paginatedWishes.map((wish) => (
                        <tr key={wish.id} className="border-b border-taupe/15 last:border-0">
                          <td className="py-4 pr-4 align-top text-lg text-milk">{wish.name}</td>
                          <td className="py-4 pr-4 align-top text-oat/85">{wish.location || '—'}</td>
                          <td className="py-4 pr-4 align-top text-oat/85">
                            <span
                              className={
                                wish.visibility === 'private'
                                  ? 'text-taupe'
                                  : 'text-oat'
                              }
                            >
                              {wish.visibility}
                            </span>
                          </td>
                          <td className="max-w-xl py-4 pr-4 align-top text-oat/85">
                            <ExpandableText text={wish.message} />
                          </td>
                          <td className="py-4 align-top text-sm text-oat/70">
                            {formatTimestamp(wish.submittedAt)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <Pagination
                label="Wish pages"
                page={currentWishPage}
                pageCount={wishPageCount}
                total={filteredWishes.length}
                onPageChange={setWishPage}
              />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
