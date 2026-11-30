import { FormEvent, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import { submitContact } from "@/lib/contact";
import { Seo } from "@/lib/seo";

const fieldClass =
  "mt-1.5 w-full rounded-xl border border-[color:var(--pink-line)] bg-white/80 px-4 py-3 text-base outline-none transition focus:border-gold-deep focus:ring-2 focus:ring-gold-deep/20";
const labelClass = "text-xs font-medium uppercase tracking-[0.14em] text-gold-deep";

export function EventInquiryPage() {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const type = String(form.get("event_type") ?? "");
    const date = String(form.get("event_date") ?? "");
    const guests = String(form.get("guests") ?? "");
    const venue = String(form.get("venue") ?? "");
    const details = String(form.get("details") ?? "");

    const message = [
      `Event inquiry: ${type}`,
      `Preferred date: ${date || "Flexible"}`,
      `Estimated guests: ${guests || "To be confirmed"}`,
      `Venue/location: ${venue || "To be confirmed"}`,
      "",
      details,
    ].join("\n");

    setError(null);
    setStatus(null);
    setSending(true);
    try {
      await submitContact({
        name: String(form.get("name") || ""),
        email: String(form.get("email") || ""),
        phone: String(form.get("phone") || ""),
        message,
        honeypot: String(form.get("company_fax") || ""),
      });
      setStatus("Thank you. Your event inquiry has been received, and we'll be in touch soon.");
      formElement.reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your inquiry. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="event-page mx-auto max-w-5xl px-4 pb-20 pt-12">
      <Seo
        title="Plan an Event"
        description="Inquire about brunches, bridal celebrations, floral styling and floral arrangements with Mïelle L’amour."
        path="/events"
      />

      <div className="event-intro">
        <Reveal>
          <header className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.28em] text-gold-deep">Private celebrations</p>
            <h1 className="mt-3 font-serif text-5xl sm:text-6xl">Plan your beautiful occasion</h1>
            <div className="gold-line mt-5 max-w-[6.5rem]" aria-hidden />
            <p className="mt-5 text-lg text-ink-muted">
              Brunches, bridal moments, floral styling and bespoke floral arrangements, considered down to every detail.
            </p>
          </header>
        </Reveal>

        <figure className="atmosphere-figure">
          <img
            className="is-petals"
            src="/brand/petals.jpg"
            alt="Pink rose petals on white"
          />
        </figure>
      </div>

      <Reveal delay={60}>
        <form
          onSubmit={onSubmit}
          aria-busy={sending}
          className="mt-10 grid gap-5 rounded-[1.5rem] border border-[color:var(--pink-line)] bg-white/70 p-6 shadow-[0_20px_60px_-30px_rgba(180,110,120,0.35)] sm:p-8 md:grid-cols-2"
        >
          <p className="hidden" aria-hidden>
            <label>
              Company fax
              <input name="company_fax" tabIndex={-1} autoComplete="off" />
            </label>
          </p>

          <div>
            <label htmlFor="name" className={labelClass}>Name</label>
            <input id="name" name="name" required autoComplete="name" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>Phone</label>
            <input id="phone" name="phone" required type="tel" autoComplete="tel" className={fieldClass} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" name="email" type="email" autoComplete="email" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="event_type" className={labelClass}>Event or service</label>
            <select id="event_type" name="event_type" required className={fieldClass}>
              <option value="">Choose an option</option>
              <option>Brunch</option>
              <option>Bridal services</option>
              <option>Floral styling</option>
              <option>Floral arrangements</option>
              <option>Combined event package</option>
            </select>
          </div>
          <div>
            <label htmlFor="event_date" className={labelClass}>Preferred date</label>
            <input id="event_date" name="event_date" type="date" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="guests" className={labelClass}>Estimated guests</label>
            <input id="guests" name="guests" type="number" min="1" className={fieldClass} />
          </div>
          <div>
            <label htmlFor="venue" className={labelClass}>Venue or location</label>
            <input id="venue" name="venue" className={fieldClass} />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="details" className={labelClass}>Tell us about your occasion</label>
            <textarea id="details" name="details" rows={6} required className={fieldClass} />
          </div>

          <div aria-live="polite" className="md:col-span-2 min-h-[1.25rem]">
            {error ? <p className="text-sm text-[var(--error)]">{error}</p> : null}
            {status ? <p className="text-sm text-[var(--success)]">{status}</p> : null}
          </div>

          <div className="md:col-span-2">
            <button type="submit" className="btn-gold disabled:cursor-not-allowed disabled:opacity-60" disabled={sending}>
              {sending ? "Sending inquiry…" : "Send event inquiry"}
            </button>
          </div>
        </form>
      </Reveal>
    </div>
  );
}
