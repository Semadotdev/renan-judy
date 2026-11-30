import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import { PenLine } from 'lucide-react';
import { weddingConfig } from '../config/weddingConfig';
import { sendEmailSubmission } from '../lib/emailSubmit';
import { wishWallDb } from '../lib/firebase';
import Reveal from './Reveal';
import SectionHeading from './SectionHeading';

type WishVisibility = 'public' | 'private';

interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  location: string;
  submittedAt: string;
}

function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(iso));
}

export default function Guestbook() {
  const [entries, setEntries] = useState<GuestbookEntry[]>([]);
  const [form, setForm] = useState({
    name: '',
    message: '',
    location: '',
    visibility: 'public' as WishVisibility,
  });
  const [submittedVisibility, setSubmittedVisibility] = useState<WishVisibility>('public');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');
  const [error, setError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [wallError, setWallError] = useState('');

  useEffect(() => {
    if (!wishWallDb) return;

    const wishesQuery = query(
      collection(wishWallDb, 'wedding_wishes'),
      where('visibility', '==', 'public'),
      orderBy('submittedAt', 'desc'),
      limit(50),
    );

    return onSnapshot(
      wishesQuery,
      (snapshot) => {
        setWallError('');
        setEntries(
          snapshot.docs.map((doc) => ({
            id: doc.id,
            ...(doc.data() as Omit<GuestbookEntry, 'id'>),
          })),
        );
      },
      (err) => {
        console.warn('Guestbook could not be loaded', err);
        setWallError('The wish wall could not be loaded right now.');
      },
    );
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!form.name.trim() || !form.message.trim()) {
      setError('A name and wish are needed to leave a postcard.');
      setSubmitError('');
      return;
    }

    setError('');
    setSubmitError('');
    setStatus('submitting');
    setSubmittedVisibility(form.visibility);

    const wish = {
      name: form.name.trim(),
      message: form.message.trim(),
      location: form.location.trim(),
      submittedAt: new Date().toISOString(),
    };

    try {
      if (!wishWallDb) {
        throw new Error('The wish wall is not available yet. Please try again.');
      }

      await addDoc(collection(wishWallDb, 'wedding_wishes'), {
        ...wish,
        visibility: form.visibility,
      });

      if (form.visibility === 'private') {
        await sendEmailSubmission({
          template: 'wishes',
          subject: `Private wish — ${wish.name}`,
          fields: {
            name: wish.name,
            from: wish.location || '—',
            postcard: wish.message,
            submitted_at: wish.submittedAt,
            visibility: 'Private',
          },
        });
      }

      setForm({ name: '', message: '', location: '', visibility: 'public' });
      setStatus('submitted');

      window.setTimeout(() => setStatus('idle'), 3800);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'Your postcard could not be sent. Please try again.',
      );
      setStatus('idle');
    }
  };

  const activeVisibility = status === 'submitted' ? submittedVisibility : form.visibility;

  const mailtoHref = `mailto:${weddingConfig.submissions.email}?subject=${encodeURIComponent(
    `Postcard — ${form.name.trim() || 'Guest'}`,
  )}&body=${encodeURIComponent(
    [
      `Name: ${form.name.trim()}`,
      `From: ${form.location.trim() || '—'}`,
      `Postcard: ${form.message.trim()}`,
    ].join('\n'),
  )}`;

  return (
    <section id="wishes" className="relative overflow-hidden py-24 text-milk sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionHeading
          eyebrow="Chapter X"
          title="Wishes for the Day"
          intro="Leave us a message for the road ahead."
          dark
        />

        <div className="mt-14 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <Reveal>
            <form
              onSubmit={handleSubmit}
              className="night-panel relative overflow-hidden border border-taupe/30 p-7 sm:p-9"
              noValidate
            >
              <div className="flex items-center gap-3">
                <PenLine size={16} strokeWidth={1.4} className="text-taupe" />
                <p className="eyebrow text-taupe">Leave a postcard</p>
              </div>

              <div className="mt-6 grid gap-4">
                <label className="block">
                  <span className="font-sans text-[0.56rem] uppercase tracking-[0.22em] text-oat/80">
                    Name *
                  </span>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="mt-2 field text-milk placeholder:text-milk/60"
                    placeholder="Your name"
                  />
                </label>

                <label className="block">
                  <span className="font-sans text-[0.56rem] uppercase tracking-[0.22em] text-oat/80">
                    From (optional)
                  </span>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(event) => setForm({ ...form, location: event.target.value })}
                    className="mt-2 field text-milk placeholder:text-milk/60"
                    placeholder="City or place"
                  />
                </label>

                <label className="block">
                  <span className="font-sans text-[0.56rem] uppercase tracking-[0.22em] text-oat/80">
                    Your wish *
                  </span>
                  <textarea
                    rows={6}
                    value={form.message}
                    onChange={(event) => setForm({ ...form, message: event.target.value })}
                    className="mt-2 field resize-none text-milk placeholder:text-milk/60"
                    placeholder="Fair winds and following seas..."
                  />
                </label>
              </div>

              <fieldset className="mt-5">
                <legend className="font-sans text-[0.56rem] uppercase tracking-[0.22em] text-oat/80">
                  Where should this go?
                </legend>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {(
                    [
                      {
                        value: 'public' as const,
                        label: 'On the wall',
                        help: 'Shared with everyone on the wish wall.',
                      },
                      {
                        value: 'private' as const,
                        label: 'Just to Judy & Renan',
                        help: 'Only the couple receives it by email.',
                      },
                    ]
                  ).map((option) => (
                    <label
                      key={option.value}
                      className={`cursor-pointer border px-4 py-3 transition-colors focus-within:ring-1 focus-within:ring-taupe/60 ${
                        form.visibility === option.value
                          ? 'border-taupe/70 bg-oat/5'
                          : 'border-taupe/25 hover:border-taupe/45'
                      }`}
                    >
                      <input
                        type="radio"
                        name="wish-visibility"
                        value={option.value}
                        checked={form.visibility === option.value}
                        onChange={() =>
                          setForm((current) => ({ ...current, visibility: option.value }))
                        }
                        className="sr-only"
                      />
                      <span className="block font-sans text-[0.58rem] uppercase tracking-[0.18em] text-milk/85">
                        {option.label}
                      </span>
                      <span className="mt-1.5 block font-body text-sm italic leading-snug text-oat/80">
                        {option.help}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {error && (
                <p className="mt-4 font-body text-sm leading-relaxed text-oat/85">{error}</p>
              )}

              {submitError && (
                <p role="alert" className="mt-4 font-body text-sm leading-relaxed text-oat/85">
                  {submitError}{' '}
                  <a
                    href={mailtoHref}
                    className="underline decoration-taupe/50 underline-offset-4 transition-colors hover:text-milk"
                  >
                    Email us directly
                  </a>
                  .
                </p>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="cinematic-link mt-6 w-full justify-between border-taupe/55 text-milk disabled:opacity-40"
              >
                <span>
                  {status === 'submitting'
                    ? 'Sealing the postcard...'
                    : status === 'submitted'
                      ? activeVisibility === 'public'
                        ? 'Postcard pinned to the wall'
                        : 'Postcard sent to the couple'
                      : 'Send your wish'}
                </span>
                <PenLine size={14} strokeWidth={1.5} />
              </button>

              <p className="mt-5 font-sans text-[0.54rem] uppercase tracking-[0.18em] text-oat/75">
                {activeVisibility === 'public'
                  ? 'Your postcard joins the wall for everyone to read.'
                  : 'Your postcard goes only to Judy & Renan by email.'}
              </p>
            </form>
          </Reveal>

          {wallError && (
            <p role="alert" className="font-body text-sm leading-relaxed text-oat/85">
              {wallError}
            </p>
          )}

          <div className="space-y-4">
            {entries.length === 0 ? (
              <Reveal delay={0.1}>
                <div className="border border-taupe/25 px-6 py-12 text-center">
                  <p className="font-display text-4xl text-milk/90">Fair winds.</p>
                  <p className="chapter-copy mt-3 text-lg italic text-oat/80">
                    Be the first to leave a wish.
                  </p>
                </div>
              </Reveal>
            ) : (
              entries.map((entry, index) => (
                <Reveal key={entry.id} delay={index * 0.05}>
                  <motion.article
                    className="paper relative overflow-hidden border border-taupe/30 px-6 py-7 text-charcoal"
                    whileHover={{ y: -4 }}
                    transition={{ duration: 0.45 }}
                  >
                    <div className="absolute inset-3 border border-mocha/10" />
                    <div className="relative">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-display text-2xl">{entry.name}</p>
                          {entry.location && (
                            <p className="font-sans text-[0.56rem] uppercase tracking-[0.18em] text-mocha/50">
                              {entry.location}
                            </p>
                          )}
                        </div>
                        <p className="font-sans text-[0.54rem] uppercase tracking-[0.18em] text-mocha/40">
                          {formatDate(entry.submittedAt)}
                        </p>
                      </div>
                      <p className="chapter-copy mt-4 max-w-2xl text-xl italic text-mocha">
                        “{entry.message}”
                      </p>
                    </div>
                  </motion.article>
                </Reveal>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
