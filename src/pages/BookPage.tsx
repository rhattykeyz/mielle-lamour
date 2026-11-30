import { FormEvent, useMemo, useState } from "react";
import type { ChangeEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Reveal } from "@/components/motion/Reveal";
import { addDays, format } from "date-fns";
import { useCategories, usePublicSettings, useServices, useStaff } from "@/hooks/usePublicData";
import { createBooking, loadAvailability, uploadInspiration } from "@/lib/booking";
import { formatTime, money, realValue, visibleCopy } from "@/lib/format";
import { Seo } from "@/lib/seo";
import type { Slot } from "@/types";

export function BookPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { data: categories } = useCategories();
  const { data: services } = useServices();
  const { data: staff } = useStaff();
  const { data: settings } = usePublicSettings();
  const cancellationPolicy = realValue(settings?.cancellation_policy);

  const [selected, setSelected] = useState<string[]>(() => {
    const s = params.get("service");
    return s ? [s] : [];
  });
  const [staffId, setStaffId] = useState<string>("any");
  const [date, setDate] = useState(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [inspo, setInspo] = useState<File | null>(null);
  const [inspoPreview, setInspoPreview] = useState("");

  const chosen = (services ?? []).filter((s) => selected.includes(s.id));
  const total = chosen.reduce((a, s) => a + Number(s.price_ghs), 0);

  const grouped = useMemo(() => {
    return (categories ?? [])
      .map((c) => ({ cat: c, items: (services ?? []).filter((s) => s.category_id === c.id) }))
      .filter((g) => g.items.length);
  }, [categories, services]);

  function clearTimes() {
    setSlots([]);
    setSlot(null);
  }

  async function loadSlots() {
    setError(null);
    setSlot(null);
    if (!selected.length) {
      setSlots([]);
      setError("Choose at least one service.");
      return;
    }
    setLoadingSlots(true);
    try {
      const next = await loadAvailability({
        serviceIds: selected,
        staffId: staffId === "any" ? null : staffId,
        date,
      });
      setSlots(next);
      if (!next.length) setError("No free times on that day. Try another date or stylist.");
    } catch (err) {
      setSlots([]);
      setError(err instanceof Error ? err.message : "Could not load times");
    } finally {
      setLoadingSlots(false);
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selected.length) {
      setError("Choose at least one service.");
      return;
    }
    if (!slot) {
      setError("Please choose a time.");
      return;
    }
    const form = new FormData(e.currentTarget);
    if (String(form.get("company_fax") || "").trim()) {
      setError("Could not complete booking");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const writtenNotes = String(form.get("notes") || "").trim();
      let notes = writtenNotes;
      if (inspo) {
        const photoUrl = await uploadInspiration(inspo);
        notes = [writtenNotes, `Inspiration: ${photoUrl}`].filter(Boolean).join("\n");
      }
      const booking = await createBooking({
        serviceIds: selected,
        staffId: slot.staff_id,
        startsAt: slot.starts_at,
        clientName: String(form.get("name") || ""),
        clientPhone: String(form.get("phone") || ""),
        clientEmail: String(form.get("email") || ""),
        notes,
        consent: form.get("consent") === "on",
        policyAgreed: form.get("policy") === "on",
      });
      sessionStorage.setItem("mielle-last-booking", JSON.stringify(booking));
      navigate("/book/confirmed", { state: { booking } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete booking");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="book-page mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div>
      <Seo
        title="Book an appointment"
        description="Book nails, beauty or spa at Mïelle L’amour in Accra. Pay in person."
        path="/book"
      />
      <div className="book-intro">
        <Reveal>
          <h1 className="font-serif text-5xl">Book with Mïelle L’amour</h1>
          <div className="gold-line mt-4 max-w-[6.5rem]" aria-hidden />
          <p className="mt-3 text-ink-muted">
            Payment is made in person at the salon. No account needed.
          </p>
        </Reveal>

        <figure className="atmosphere-figure">
          <img
            className="is-butterflies"
            src="/brand/butterflies.jpg"
            alt="Pink butterflies on a soft pink field"
          />
        </figure>
      </div>

      <Reveal delay={60}>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">1. Services</h2>
        <label htmlFor="booking-service" className="mt-3 block text-sm uppercase tracking-widest text-gold-deep">
          Choose a service
        </label>
        <select
          id="booking-service"
          className="mt-2"
          value={selected[0] ?? ""}
          onChange={(event) => {
            setSelected(event.target.value ? [event.target.value] : []);
            clearTimes();
          }}
        >
          <option value="">Select a service</option>
          {grouped.map(({ cat, items }) => (
            <optgroup key={cat.id} label={visibleCopy(cat.name)}>
              {items.map((service) => (
                <option key={service.id} value={service.id}>
                  {visibleCopy(service.name)} — {money(service.price_ghs, service.price_from)}
                  {service.requires_deposit ? " · deposit required" : ""}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        {!!chosen.length && (
          <p className="mt-3 text-sm">
            {money(total)}
          </p>
        )}
      </section>
      </Reveal>

      <Reveal delay={100}>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">2. Team member</h2>
        <select
          className="mt-3"
          value={staffId}
          onChange={(e) => {
            setStaffId(e.target.value);
            clearTimes();
          }}
        >
          <option value="any">Any available</option>
          {(staff ?? []).map((s) => (
            <option key={s.id} value={s.id}>
              {s.full_name}
            </option>
          ))}
        </select>
      </section>
      </Reveal>

      <Reveal delay={140}>
      <section className="mt-8">
        <h2 className="font-serif text-2xl">3. Date & time</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="flex-1">
            <label htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                clearTimes();
              }}
            />
          </div>
          <button type="button" className="btn-gold" onClick={loadSlots} disabled={loadingSlots}>
            {loadingSlots ? "Checking…" : "Show times"}
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {slots.map((s) => (
            <button
              key={`${s.staff_id}-${s.starts_at}`}
              type="button"
              onClick={() => setSlot(s)}
              className={`rounded-full px-4 py-2 text-sm ${
                slot?.starts_at === s.starts_at && slot.staff_id === s.staff_id
                  ? "bg-gold"
                  : "bg-cream"
              }`}
            >
              {formatTime(s.starts_at)}
              {staffId === "any" ? ` · ${s.staff_name.split(" ")[0]}` : ""}
            </button>
          ))}
        </div>
      </section>
      </Reveal>

      <Reveal delay={180}>
      <form onSubmit={onSubmit} className="mt-8 space-y-4 border-t-2 border-[color:var(--pink-line)] pt-6">
        <h2 className="font-serif text-2xl">4. Your details</h2>
        <p className="hidden" aria-hidden>
          <label>
            Company fax
            <input name="company_fax" tabIndex={-1} autoComplete="off" />
          </label>
        </p>
        <div>
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required autoComplete="name" />
        </div>
        <div>
          <label htmlFor="phone">Phone</label>
          <input id="phone" name="phone" required autoComplete="tel" inputMode="tel" />
        </div>
        <div>
          <label htmlFor="email">Email (optional, for confirmation & reminders)</label>
          <input id="email" name="email" type="email" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="notes">Notes</label>
          <textarea id="notes" name="notes" rows={3} />
        </div>
        <div className="book-inspo">
          <label htmlFor="inspo">Upload an inspiration photo</label>
          <p>Optional. Show the set you want, and the salon will see it with your booking.</p>
          <input
            id="inspo"
            name="inspo"
            type="file"
            accept="image/*"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const file = event.target.files?.[0] ?? null;
              setInspo(file);
              setInspoPreview((current) => {
                if (current) URL.revokeObjectURL(current);
                return file ? URL.createObjectURL(file) : "";
              });
            }}
          />
          {inspoPreview ? <img src={inspoPreview} alt="Your inspiration" /> : null}
        </div>
        <label className="flex items-start gap-3 normal-case tracking-normal">
          <input type="checkbox" name="policy" className="mt-1 w-auto" required />
          <span>
            Please cancel or reschedule at least 24 hours before your appointment.{" "}
            <Link to="/cancellation" className="underline">
              Read the policy
            </Link>
          </span>
        </label>
        <label className="flex items-start gap-3 normal-case tracking-normal">
          <input type="checkbox" name="consent" className="mt-1 w-auto" required />
          <span>
            I agree to Mïelle L’amour storing my name, phone, optional email and optional
            inspiration photo to manage this booking.{" "}
            <Link to="/privacy" className="underline">
              Privacy notice
            </Link>
          </span>
        </label>
        {error && <p className="text-sm text-[var(--error)]">{error}</p>}
        <p className="text-xs text-ink-muted">
          {cancellationPolicy ? visibleCopy(cancellationPolicy) : null}
        </p>
        <button type="submit" className="btn-gold" disabled={submitting}>
          {submitting ? "Booking…" : "Confirm booking"}
        </button>
      </form>
      </Reveal>
      </div>
    </div>
  );
}
