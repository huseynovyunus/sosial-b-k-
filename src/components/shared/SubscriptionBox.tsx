import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, User } from 'lucide-react';
import { subscribeToSite } from '../../lib/api';
import type { SiteTheme } from '../../types/cms';

interface SubscriptionBoxProps {
  siteId: string;
  siteName: string;
  theme: SiteTheme;
  isDark?: boolean;
  onSubscribed?: () => void;
}

export function SubscriptionBox({
  siteId,
  siteName,
  theme,
  isDark = false,
  onSubscribed,
}: SubscriptionBoxProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'duplicate' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setStatus('error');
      setErrorMsg('Please enter your email address.');
      return;
    }
    setStatus('submitting');
    try {
      const res = await subscribeToSite({ siteId, email: email.trim(), name: name.trim() });
      setStatus(res.alreadySubscribed ? 'duplicate' : 'success');
      if (!res.alreadySubscribed) {
        setEmail('');
        setName('');
        onSubscribed?.();
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'An error occurred while subscribing.');
    }
  };

  const effectiveDark = isDark || theme === 'tech';

  const containerStyle = effectiveDark
    ? 'bg-[#111A2E] border border-slate-700/80 text-slate-100 shadow-lg shadow-black/20'
    : theme === 'editorial'
    ? 'bg-white border border-stone-200/90 text-stone-900 shadow-sm'
    : theme === 'finance'
    ? 'bg-white border border-slate-200 text-slate-900 shadow-sm'
    : theme === 'culture'
    ? 'bg-[#FBF9F4] border border-stone-300/80 text-stone-900 shadow-sm'
    : 'bg-white border border-slate-200 text-slate-900 shadow-sm';

  const accentBarStyle =
    theme === 'tech'
      ? 'from-sky-500 via-cyan-400 to-sky-600'
      : theme === 'finance'
      ? 'from-[#047857] via-emerald-500 to-[#0F2942]'
      : theme === 'culture'
      ? 'from-[#2D5A27] via-emerald-700 to-stone-700'
      : theme === 'sports'
      ? 'from-[#F59E0B] via-amber-400 to-slate-900'
      : 'from-[#B91C1C] via-red-600 to-stone-900';

  const iconBoxStyle = effectiveDark
    ? theme === 'tech'
      ? 'bg-sky-500/15 border-sky-500/30 text-sky-400'
      : 'bg-red-500/15 border-red-500/30 text-red-400'
    : theme === 'editorial'
    ? 'bg-red-50 border-red-200/80 text-[#B91C1C]'
    : theme === 'finance'
    ? 'bg-emerald-50 border-emerald-200 text-[#047857]'
    : theme === 'culture'
    ? 'bg-[#EAE3D5] border-stone-300 text-[#2D5A27]'
    : 'bg-amber-50 border-amber-200 text-amber-700';

  const inputStyle = effectiveDark
    ? 'bg-slate-950/70 border-slate-700 text-white placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-500/20'
    : 'bg-stone-50/70 border-stone-200 text-slate-900 placeholder:text-stone-400 focus:bg-white focus:border-stone-500 focus:ring-2 focus:ring-stone-300/40';

  const buttonStyle =
    theme === 'editorial'
      ? 'bg-[#B91C1C] hover:bg-red-800 text-white'
      : theme === 'tech'
      ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold'
      : theme === 'finance'
      ? 'bg-[#047857] hover:bg-emerald-800 text-white'
      : theme === 'culture'
      ? 'bg-[#2D5A27] hover:bg-[#22461D] text-white'
      : 'bg-[#F59E0B] hover:bg-amber-400 text-slate-950 font-bold';

  const headingFont =
    theme === 'editorial'
      ? 'font-editorial-serif'
      : theme === 'culture'
      ? 'font-culture-serif'
      : theme === 'tech'
      ? 'font-tech-display'
      : '';

  return (
    <section
      id="subscribe"
      aria-labelledby="subscribe-heading"
      className={`overflow-hidden rounded-2xl transition-colors ${containerStyle}`}
    >
      <div className={`h-1 w-full bg-gradient-to-r ${accentBarStyle}`} aria-hidden="true" />

      <div className="p-6 sm:p-9">
        <div className="mx-auto flex max-w-5xl flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex max-w-md items-start gap-4">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${iconBoxStyle}`}
              aria-hidden="true"
            >
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="subscribe-heading"
                className={`text-xl font-bold tracking-tight sm:text-2xl ${headingFont}`}
              >
                Subscribe to {siteName}
              </h2>
              <p className={`mt-1 text-sm leading-relaxed ${effectiveDark ? 'text-slate-300' : 'text-stone-600'}`}>
                Receive weekly digests, breaking stories, and curated news directly in your inbox.
              </p>
            </div>
          </div>

          <div className="w-full lg:max-w-xl">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1.35fr_auto]">
              <div className="relative">
                <label htmlFor={`sub-name-${siteId}`} className="sr-only">
                  Your name
                </label>
                <User
                  className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                    effectiveDark ? 'text-slate-400' : 'text-stone-400'
                  }`}
                  aria-hidden="true"
                />
                <input
                  id={`sub-name-${siteId}`}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className={`h-11 w-full rounded-lg border pl-9 pr-3 text-sm outline-none transition-all ${inputStyle}`}
                />
              </div>

              <div className="relative">
                <label htmlFor={`sub-email-${siteId}`} className="sr-only">
                  Email address
                </label>
                <Mail
                  className={`pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 ${
                    effectiveDark ? 'text-slate-400' : 'text-stone-400'
                  }`}
                  aria-hidden="true"
                />
                <input
                  id={`sub-email-${siteId}`}
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`h-11 w-full rounded-lg border pl-9 pr-3 text-sm outline-none transition-all ${inputStyle}`}
                />
              </div>

              <button
                type="submit"
                disabled={status === 'submitting'}
                className={`inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg px-5 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-60 ${buttonStyle}`}
              >
                <span>{status === 'submitting' ? 'Sending...' : 'Subscribe'}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              {status === 'success' ? (
                <p className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400" role="status">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Thank you! Your subscription to {siteName} has been confirmed.</span>
                </p>
              ) : status === 'duplicate' ? (
                <p className="font-medium text-amber-600" role="status">
                  This email address is already subscribed to {siteName}.
                </p>
              ) : status === 'error' && errorMsg ? (
                <p className="font-medium text-red-500" role="alert">
                  {errorMsg}
                </p>
              ) : (
                <p className={effectiveDark ? 'text-slate-400' : 'text-stone-500'}>
                  No spam. Unsubscribe anytime with a single click.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
