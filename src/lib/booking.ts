import { compressImage } from "@/lib/compressImage";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import type { Slot } from "@/types";

export type CreatedBooking = {
  id: string;
  reference: string;
  status: string;
  starts_at: string;
  ends_at: string;
  total_price: number;
  deposit_required: boolean;
  deposit_amount: number;
  deposit_hold_until: string | null;
  manage_token: string;
  mobile_money: { network?: string; name?: string; number?: string; instructions?: string } | null;
};

export type ManagedBooking = {
  reference: string;
  status: string;
  starts_at: string;
  staff_name: string;
  service_ids?: string[];
  services: { id?: string; name: string }[];
};

function assertConfigured() {
  if (!supabaseConfigured) {
    throw new Error("Booking is not connected yet. Add the Supabase keys in .env.local and reload.");
  }
}

function fail(error: { message?: string } | null, fallback: string): never {
  const message = error?.message || fallback;
  if (message.includes("INSIDE_WINDOW")) throw new Error("INSIDE_WINDOW");
  if (/gen_random_bytes|digest\(/.test(message)) {
    throw new Error("Booking could not be saved. Please WhatsApp the salon and we will take the appointment.");
  }
  throw new Error(message);
}

/** Keep a leading + and drop spaces, dashes and brackets before the database check. */
export function normalizePhone(value: string) {
  const raw = value.trim();
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") || digits.startsWith("233")) return `+${digits.replace(/^\+/, "")}`;
  return digits;
}

export async function loadAvailability(input: {
  serviceIds: string[];
  staffId: string | null;
  date: string;
}) {
  assertConfigured();
  const { data, error } = await supabase.rpc("get_available_slots", {
    p_service_ids: input.serviceIds,
    p_staff_id: input.staffId,
    p_date: input.date,
  });
  if (error) fail(error, "Could not load times");
  return (data ?? []) as Slot[];
}

/** Save an optional inspiration photo and return a link the salon can open. */
export async function uploadInspiration(file: File) {
  assertConfigured();
  const blob = await compressImage(file, 1400, 0.8);
  const path = `public/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("booking-inspo").upload(path, blob, {
    contentType: "image/jpeg",
    upsert: false,
  });
  if (error) throw new Error("The inspiration photo could not be uploaded. Try a smaller picture, or remove it and book.");
  const { data } = supabase.storage.from("booking-inspo").getPublicUrl(path);
  if (!data.publicUrl) throw new Error("The inspiration photo could not be uploaded.");
  return data.publicUrl;
}

export async function createBooking(input: {
  serviceIds: string[];
  staffId: string | null;
  startsAt: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  notes: string;
  consent: boolean;
  policyAgreed: boolean;
  source?: "online" | "admin";
}) {
  assertConfigured();
  const { data, error } = await supabase.rpc("create_public_booking", {
    p_service_ids: input.serviceIds,
    p_staff_id: input.staffId,
    p_starts_at: input.startsAt,
    p_client_name: input.clientName,
    p_client_phone: normalizePhone(input.clientPhone),
    p_client_email: input.clientEmail,
    p_notes: input.notes,
    p_consent: input.consent,
    p_policy_agreed: input.policyAgreed,
    p_source: input.source ?? "online",
  });
  if (error) fail(error, "Could not complete booking");
  if (!data?.reference || !data?.manage_token) {
    throw new Error("Could not complete booking");
  }
  return data as CreatedBooking;
}

export async function getManagedBooking(token: string) {
  assertConfigured();
  const { data, error } = await supabase.rpc("get_booking_by_token", { p_token: token });
  if (error) fail(error, "Booking not found");
  return data as ManagedBooking;
}

export async function cancelManagedBooking(token: string) {
  assertConfigured();
  const { error } = await supabase.rpc("cancel_booking_by_token", {
    p_token: token,
    p_reason: null,
  });
  if (error) fail(error, "Could not cancel");
}

export async function rescheduleManagedBooking(token: string, slot: Slot) {
  assertConfigured();
  const { error } = await supabase.rpc("reschedule_booking_by_token", {
    p_token: token,
    p_starts_at: slot.starts_at,
    p_staff_id: slot.staff_id,
  });
  if (error) fail(error, "Could not reschedule");
}

export function serviceIdsForBooking(booking: ManagedBooking) {
  if (booking.service_ids?.length) return booking.service_ids;
  return booking.services.map((service) => service.id).filter((id): id is string => Boolean(id));
}
