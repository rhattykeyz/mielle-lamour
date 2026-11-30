import { supabase, supabaseConfigured } from "@/lib/supabase";

export async function submitContact(input: {
  name: string;
  email: string;
  phone: string;
  message: string;
  honeypot?: string;
}) {
  if (!supabaseConfigured) {
    throw new Error("Messages are not connected yet. Add the Supabase keys in .env.local and reload.");
  }
  if ((input.honeypot ?? "").trim()) {
    return;
  }
  const { error } = await supabase.rpc("submit_contact", {
    p_name: input.name,
    p_email: input.email,
    p_phone: input.phone,
    p_message: input.message,
    p_honeypot: "",
  });
  if (error) throw new Error(error.message || "Could not send your message");
}
