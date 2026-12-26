import { Check, Copy, Mail } from 'lucide-react';
import { useState } from 'react';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { siteConfig } from '../../config/site';

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState(false);
  const [copied, setCopied] = useState(false);

  const validateAndPrepare = (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setPrepared(false);

    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 15) {
      setError('Please include a brief message (at least 15 characters).');
      return;
    }
    setPrepared(true);
  };

  const formattedBody = `Name: ${name.trim()}\nEmail: ${email.trim()}\nSubject: ${subject}\n\n${message.trim()}`;
  const mailtoHref = `mailto:${siteConfig.contactEmail}?subject=${encodeURIComponent(
    `[Tools Master] ${subject} – ${name.trim()}`
  )}&body=${encodeURIComponent(formattedBody)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`To: ${siteConfig.contactEmail}\n${formattedBody}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <>
      <SEOHead
        title="Contact Us – Feedback & Support | Tools Master"
        description="Contact Tools Master for bug reports, tool suggestions, privacy questions, or general feedback."
        path="/contact/"
      />

      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Contact Us' }]} />

        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
            Contact Us
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Have feedback, found an issue, or want to suggest a new browser-side tool?
            Because {siteConfig.name} runs without a backend database, submitting this form prepares a ready-to-send email draft for your mail client.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-12">
          <form
            onSubmit={validateAndPrepare}
            noValidate
            className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 md:col-span-8 dark:border-slate-800 dark:bg-[#111B2E]"
          >
            <div>
              <label
                htmlFor="contact-name"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Your Name
              </label>
              <input
                id="contact-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-email"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Email Address
              </label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor="contact-subject"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Topic
              </label>
              <select
                id="contact-subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="General Inquiry">General Inquiry</option>
                <option value="Bug Report">Bug Report</option>
                <option value="Tool Suggestion">Tool Suggestion</option>
                <option value="Privacy or Legal Question">Privacy or Legal Question</option>
                <option value="Advertising Inquiry">Advertising Inquiry</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="contact-message"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Message
              </label>
              <textarea
                id="contact-message"
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details about your question, bug report, or tool request…"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Prepare Email Draft
              </button>
              <button
                type="button"
                onClick={() => {
                  setName('');
                  setEmail('');
                  setMessage('');
                  setError('');
                  setPrepared(false);
                }}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Reset
              </button>
            </div>

            {prepared && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 text-sm dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <p className="font-medium text-emerald-900 dark:text-emerald-200">
                  Your message draft is ready to send.
                </p>
                <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                  No data was submitted to a server. Open your email client below or copy the formatted text.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2.5">
                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-medium text-white hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Open Email App
                  </a>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy Message'}
                  </button>
                </div>
              </div>
            )}
          </form>

          <aside className="space-y-4 md:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm dark:border-slate-800 dark:bg-slate-900/60">
              <h2 className="font-display text-base font-semibold text-navy-900 dark:text-white">
                Direct Email
              </h2>
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="mt-2 block break-all font-medium text-accent-blue hover:underline dark:text-blue-400"
              >
                {siteConfig.contactEmail}
              </a>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Please do not email sensitive personal documents, passwords, or private keys.
                Update this contact email in <span className="font-mono">src/config/site.ts</span> before production launch.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
