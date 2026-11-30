import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { addDays, format } from "date-fns";
import {
  cancelManagedBooking,
  getManagedBooking,
  loadAvailability,
  rescheduleManagedBooking,
  serviceIdsForBooking,
  type ManagedBooking,
} from "@/lib/booking";
import { formatDateTime, formatTime, visibleCopy } from "@/lib/format";
import { Seo } from "@/lib/seo";
import type { Slot } from "@/types";

export function ManageBookingPage() {
  const { token } = useParams();
  const [booking, setBooking] = useState<ManagedBooking | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [date, setDate] = useState(format(addDays(new Date(), 1), "yyyy-MM-dd"));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [done, setDone] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);

  useEffect(() => {
    if (!token) return;
    getManagedBooking(token)
      .then(setBooking)
      .catch((e) => setError(e.message));
  }, [token]);

  function explain(message: string) {
    if (message.includes("INSIDE_WINDOW")) {
      setError("INSIDE_WINDOW");
      return;
    }
    setError(message);
  }

  async function cancel() {
    if (!token) return;
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;
    setCancelling(true);
    setError(null);
    try {
      await cancelManagedBooking(token);
      setDone("Your booking has been cancelled.");
    } catch (e) {
      explain(e instanceof Error ? e.message : "Could not cancel");
    } finally {
      setCancelling(false);
    }
  }

  async function loadSlots() {
    if (!booking) return;
    const serviceIds = serviceIdsForBooking(booking);
    if (!serviceIds.length) {
      setError("This booking has no service to reschedule.");
      return;
    }
    try {
      const next = await loadAvailability({ serviceIds, staffId: null, date });
      setSlots(next);
      setError(next.length ? null : "No free times on that day.");
    } catch (e) {
      setSlots([]);
      explain(e instanceof Error ? e.message : "Could not load times");
    }
  }

  async function reschedule(slot: Slot) {
    if (!token) return;
    setRescheduling(true);
    setError(null);
    try {
      await rescheduleManagedBooking(token, slot);
      setDone(`Your new time is ${formatDateTime(slot.starts_at)}.`);
    } catch (e) {
      explain(e instanceof Error ? e.message : "Could not reschedule");
    } finally {
      setRescheduling(false);
    }
  }

  if (error === "INSIDE_WINDOW") {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-4xl">Please contact the salon</h1>
        <p className="mt-4 text-ink-muted">
          It is within 24 hours of your appointment. Please call or WhatsApp Mïelle L’amour instead
          of changing this booking online.
        </p>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-serif text-4xl">Done</h1>
        <p className="mt-4">{done}</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <Seo
        title="Manage booking"
        description="Cancel or reschedule your Mïelle L’amour appointment."
        path="/manage"
      />
      <h1 className="font-serif text-4xl">Manage booking</h1>
      {!booking && !error && <p className="mt-4">Loading…</p>}
      {error && error !== "INSIDE_WINDOW" && <p className="mt-4 text-[var(--error)]">{error}</p>}
      {booking && (
        <div className="card mt-6 space-y-2 rounded-3xl p-6">
          <p>
            {booking.reference} · {booking.status.replace("_", " ")}
          </p>
          <p>
            {formatDateTime(booking.starts_at)} with {booking.staff_name}
          </p>
          <p className="text-sm">{booking.services.map((s) => visibleCopy(s.name)).join(", ")}</p>
          <button type="button" className="btn-ghost mt-4" onClick={cancel} disabled={cancelling}>
            {cancelling ? "Cancelling…" : "Cancel booking"}
          </button>
        </div>
      )}
      <div className="mt-8">
        <h2 className="font-serif text-2xl">Reschedule</h2>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <div className="flex-1">
            <label htmlFor="reschedule-date" className="text-xs uppercase tracking-widest text-gold-deep block mb-1">
              Select new date
            </label>
            <input
              id="reschedule-date"
              type="date"
              min={format(new Date(), "yyyy-MM-dd")}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <button type="button" className="btn-gold" onClick={loadSlots}>
            Show times
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {slots.map((s) => (
            <button
              key={`${s.staff_id}-${s.starts_at}`}
              type="button"
              className="rounded-full bg-cream px-4 py-2 text-sm transition hover:bg-gold-deep hover:text-white disabled:opacity-50"
              onClick={() => reschedule(s)}
              disabled={rescheduling}
            >
              {formatTime(s.starts_at)} · {s.staff_name.split(" ")[0]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
