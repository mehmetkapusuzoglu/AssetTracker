'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/lib/toast';

type ContactModalProps = {
  open: boolean;
  onClose: () => void;
};

/** TR mobile mask: 0(5__) ___ __ __ */
function formatTrPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('90') && digits.length > 10) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  digits = digits.slice(0, 10);
  if (!digits) return '';

  const d = digits;
  let out = '0(';
  out += d.slice(0, Math.min(3, d.length));
  if (d.length < 3) return out;
  out += ')';
  if (d.length === 3) return out;
  out += ` ${d.slice(3, Math.min(6, d.length))}`;
  if (d.length <= 6) return out;
  out += ` ${d.slice(6, Math.min(8, d.length))}`;
  if (d.length <= 8) return out;
  out += ` ${d.slice(8, 10)}`;
  return out;
}

export function ContactModal({ open, onClose }: ContactModalProps) {
  const { t } = useI18n();
  const toast = useToast();
  const { user, profile } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const display =
      profile?.displayName?.trim() || user?.displayName?.trim() || '';
    const mail = profile?.email?.trim() || user?.email?.trim() || '';
    setName(display);
    setEmail(mail);
    setPhone('');
    setSubject('');
    setMessage('');
  }, [open, profile?.displayName, profile?.email, user?.displayName, user?.email]);

  if (!open) return null;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const raw = await res.text();
      let data: { error?: string } = {};
      try {
        data = raw ? (JSON.parse(raw) as { error?: string }) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        const isHtml = /^\s*<(!doctype|html)/i.test(raw || '');
        throw new Error(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : isHtml
              ? `${t('contact.error')} (HTTP ${res.status})`
              : raw?.slice(0, 160) || t('contact.error')
        );
      }
      toast.show(t('contact.success'), 'success');
      onClose();
    } catch (error: unknown) {
      toast.show(
        error instanceof Error && error.message ? error.message : t('contact.error'),
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contact-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-sky-600 dark:text-sky-400 mb-1">
              Asset Tracker
            </p>
            <h2
              id="contact-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              {t('contact.title')}
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('contact.subtitle')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
            aria-label={t('contact.cancel')}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3.5">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('contact.name')}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-control w-full"
              autoComplete="name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('contact.email')}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-control w-full"
              autoComplete="email"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('contact.phone')}{' '}
              <span className="font-normal text-slate-400">({t('contact.optional')})</span>
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(formatTrPhone(e.target.value))}
              placeholder="0(5__) ___ __ __"
              className="form-control w-full tabular-nums"
              autoComplete="tel"
              maxLength={17}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('contact.subject')}
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="form-control w-full"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              {t('contact.message')}
            </label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="form-control w-full resize-y min-h-[6rem]"
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="h-10 px-4 rounded-xl border border-slate-300 dark:border-slate-600 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50"
            >
              {t('contact.cancel')}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 px-4 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50"
            >
              {submitting ? t('common.loading') : t('contact.send')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
