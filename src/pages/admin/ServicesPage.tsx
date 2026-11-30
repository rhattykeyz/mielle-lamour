import { FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

export function AdminServicesPage() {
  const qc = useQueryClient();
  const { data: categories } = useQuery({
    queryKey: ["admin-cats"],
    queryFn: async () =>
      (await supabase.from("service_categories").select("*").order("sort_order")).data ?? [],
  });
  const { data: services } = useQuery({
    queryKey: ["admin-svcs"],
    queryFn: async () => (await supabase.from("services").select("*").order("sort_order")).data ?? [],
  });

  const saveCat = useMutation({
    mutationFn: async (form: FormData) => {
      const { error } = await supabase.from("service_categories").insert({
        name: form.get("name"),
        slug: slug(String(form.get("name"))),
        description: form.get("description"),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-cats"] }),
  });

  const saveSvc = useMutation({
    mutationFn: async (form: FormData) => {
      const { error } = await supabase.from("services").insert({
        name: form.get("name"),
        slug: slug(String(form.get("name"))),
        category_id: form.get("category_id"),
        description: form.get("description"),
        duration_minutes: Number(form.get("duration_minutes")),
        price_ghs: Number(form.get("price_ghs")),
        price_from: form.get("price_from") === "on",
        requires_deposit: form.get("requires_deposit") === "on",
        deposit_kind: form.get("deposit_kind"),
        deposit_value: Number(form.get("deposit_value") || 0),
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-svcs"] }),
  });

  async function updateCategory(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name"));
    const { error } = await supabase.from("service_categories").update({
      name,
      slug: slug(name),
      description: form.get("description"),
    }).eq("id", id);
    if (error) throw error;
    qc.invalidateQueries({ queryKey: ["admin-cats"] });
  }

  async function updateService(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name"));
    const { error } = await supabase.from("services").update({
      name,
      slug: slug(name),
      category_id: form.get("category_id"),
      description: form.get("description"),
      duration_minutes: Number(form.get("duration_minutes")),
      price_ghs: Number(form.get("price_ghs")),
      price_from: form.get("price_from") === "on",
      requires_deposit: form.get("requires_deposit") === "on",
      deposit_kind: form.get("deposit_kind"),
      deposit_value: Number(form.get("deposit_value") || 0),
    }).eq("id", id);
    if (error) throw error;
    qc.invalidateQueries();
  }

  async function toggleVisible(table: "services" | "service_categories", id: string, is_visible: boolean) {
    await supabase.from(table).update({ is_visible }).eq("id", id);
    qc.invalidateQueries();
  }

  return (
    <div className="space-y-10">
      <h1 className="font-serif text-4xl">Services & categories</h1>
      <p className="text-sm text-ink-muted">
        Add anything new here — the public site never hard-codes the menu.
      </p>

      <form
        className="card space-y-3 rounded-3xl p-5"
        onSubmit={(e) => {
          e.preventDefault();
          saveCat.mutate(new FormData(e.currentTarget));
          e.currentTarget.reset();
        }}
      >
        <h2 className="font-serif text-2xl">New category</h2>
        <input name="name" placeholder="Name" required />
        <input name="description" placeholder="Description" />
        <button className="btn-gold" type="submit">
          Add category
        </button>
      </form>

      <ul className="space-y-2">
        {(categories ?? []).map((c) => (
          <li key={c.id} className="card rounded-2xl p-3">
            <div className="flex items-center justify-between gap-3">
              <span>{c.name}</span>
              <button type="button" onClick={() => toggleVisible("service_categories", c.id, !c.is_visible)}>
                {c.is_visible ? "Hide" : "Show"}
              </button>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-gold-deep">Edit category</summary>
              <form className="mt-3 grid gap-2" onSubmit={(event) => updateCategory(event, c.id)}>
                <input name="name" defaultValue={c.name} required />
                <input name="description" defaultValue={c.description ?? ""} placeholder="Description" />
                <button className="btn-gold" type="submit">Save category</button>
              </form>
            </details>
          </li>
        ))}
      </ul>

      <form className="card space-y-3 rounded-3xl p-5" onSubmit={onSvc(saveSvc.mutate)}>
        <h2 className="font-serif text-2xl">New service</h2>
        <input name="name" placeholder="Name" required />
        <select name="category_id" required>
          <option value="">Category</option>
          {(categories ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="description" placeholder="Description" />
        <input name="duration_minutes" type="number" placeholder="Duration (minutes)" required />
        <input name="price_ghs" type="number" step="0.01" placeholder="Price GHS" required />
        <label className="flex items-center gap-2 normal-case tracking-normal">
          <input type="checkbox" name="price_from" className="w-auto" /> Price is “from”
        </label>
        <label className="flex items-center gap-2 normal-case tracking-normal">
          <input type="checkbox" name="requires_deposit" className="w-auto" /> Requires deposit
        </label>
        <select name="deposit_kind">
          <option value="amount">Amount (GHS)</option>
          <option value="percent">Percent</option>
        </select>
        <input name="deposit_value" type="number" step="0.01" placeholder="Deposit value" />
        <button className="btn-gold" type="submit">
          Add service
        </button>
      </form>

      <ul className="space-y-2">
        {(services ?? []).map((s) => (
          <li key={s.id} className="card rounded-2xl p-3">
            <div className="flex items-center justify-between gap-3">
              <span>{s.name} · {s.duration_minutes} min · GHS {s.price_ghs}</span>
              <button type="button" onClick={() => toggleVisible("services", s.id, !s.is_visible)}>
                {s.is_visible ? "Hide" : "Show"}
              </button>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-gold-deep">Edit service</summary>
              <form className="mt-3 grid gap-2" onSubmit={(event) => updateService(event, s.id)}>
                <input name="name" defaultValue={s.name} required />
                <select name="category_id" defaultValue={s.category_id}>
                  {(categories ?? []).map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
                <input name="description" defaultValue={s.description ?? ""} placeholder="Description" />
                <input name="duration_minutes" type="number" defaultValue={s.duration_minutes} required />
                <input name="price_ghs" type="number" step="0.01" defaultValue={s.price_ghs} required />
                <label className="flex items-center gap-2 normal-case tracking-normal">
                  <input type="checkbox" name="price_from" className="w-auto" defaultChecked={s.price_from} /> Price is “from”
                </label>
                <label className="flex items-center gap-2 normal-case tracking-normal">
                  <input type="checkbox" name="requires_deposit" className="w-auto" defaultChecked={s.requires_deposit} /> Requires deposit
                </label>
                <select name="deposit_kind" defaultValue={s.deposit_kind}>
                  <option value="amount">Amount (GHS)</option>
                  <option value="percent">Percent</option>
                </select>
                <input name="deposit_value" type="number" step="0.01" defaultValue={s.deposit_value ?? 0} />
                <button className="btn-gold" type="submit">Save service</button>
              </form>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function onSvc(mutate: (f: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutate(new FormData(e.currentTarget));
    e.currentTarget.reset();
  };
}
