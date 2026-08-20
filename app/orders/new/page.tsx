'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '../../../lib/supabase';

export default function NewOrderPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<any[]>([]);
  const [csrs, setCsrs] = useState<any[]>([]);
  const [form, setForm] = useState({
    job_no: '',
    order_date: new Date().toISOString().slice(0, 10),
    customer_id: '',
    csr_id: '',
    style: '',
    add_ons: '',
    production_cost_pkr: 0,
    producer_name: '',
    shipping_cost_pkr: 0,
    shipping_weight: 0,
    shipped_via: '',
    order_quantity: 0,
    order_amount_usd: 0,
    china_costing_usd: 0,
    paid_via_stripe: false,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.from('customers').select('id, name').then(({ data }) => setCustomers(data ?? []));
    supabase.from('csrs').select('id, name').then(({ data }) => setCsrs(data ?? []));
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    // Snapshot the current conversion rate onto the order so this order's
    // profit history never shifts if the rate is updated later.
    const { data: settings } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'current_conversion_rate')
      .single();
    const rate = settings?.value?.usd_to_pkr ?? null;

    const { data: order, error } = await supabase
      .from('orders')
      .insert({ ...form, conversion_rate_used: rate })
      .select()
      .single();

    if (error) {
      alert('Could not save order: ' + error.message);
      setSaving(false);
      return;
    }

    // Every order gets an initial (Unpaid) production and shipping
    // payment record, as separate rows per the schema design.
    await supabase.from('production_payments').insert({ order_id: order.id, status: 'Unpaid' });
    await supabase.from('shipping_payments').insert({ order_id: order.id, status: 'Unpaid' });

    router.push('/orders');
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl mb-6">New Order</h1>
      <form onSubmit={handleSubmit} className="card grid grid-cols-2 gap-4">
        <Field label="Job No.">
          <input required className="input" value={form.job_no}
            onChange={(e) => setForm({ ...form, job_no: e.target.value })} />
        </Field>
        <Field label="Date">
          <input type="date" required className="input" value={form.order_date}
            onChange={(e) => setForm({ ...form, order_date: e.target.value })} />
        </Field>
        <Field label="Client">
          <select required className="input" value={form.customer_id}
            onChange={(e) => setForm({ ...form, customer_id: e.target.value })}>
            <option value="">Select client…</option>
            {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="CSR">
          <select required className="input" value={form.csr_id}
            onChange={(e) => setForm({ ...form, csr_id: e.target.value })}>
            <option value="">Select CSR…</option>
            {csrs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>
        <Field label="Style"><input className="input" value={form.style}
          onChange={(e) => setForm({ ...form, style: e.target.value })} /></Field>
        <Field label="Add Ons"><input className="input" value={form.add_ons}
          onChange={(e) => setForm({ ...form, add_ons: e.target.value })} /></Field>
        <Field label="Production Cost (PKR)"><input type="number" className="input"
          value={form.production_cost_pkr}
          onChange={(e) => setForm({ ...form, production_cost_pkr: +e.target.value })} /></Field>
        <Field label="Producer Name"><input className="input" value={form.producer_name}
          onChange={(e) => setForm({ ...form, producer_name: e.target.value })} /></Field>
        <Field label="Shipping Cost (PKR)"><input type="number" className="input"
          value={form.shipping_cost_pkr}
          onChange={(e) => setForm({ ...form, shipping_cost_pkr: +e.target.value })} /></Field>
        <Field label="Shipping Weight"><input type="number" className="input"
          value={form.shipping_weight}
          onChange={(e) => setForm({ ...form, shipping_weight: +e.target.value })} /></Field>
        <Field label="Shipped Via"><input className="input" value={form.shipped_via}
          onChange={(e) => setForm({ ...form, shipped_via: e.target.value })} /></Field>
        <Field label="Order Quantity"><input type="number" className="input"
          value={form.order_quantity}
          onChange={(e) => setForm({ ...form, order_quantity: +e.target.value })} /></Field>
        <Field label="Order Amount (USD)"><input type="number" required className="input"
          value={form.order_amount_usd}
          onChange={(e) => setForm({ ...form, order_amount_usd: +e.target.value })} /></Field>
        <Field label="China Costing (USD)"><input type="number" className="input"
          value={form.china_costing_usd}
          onChange={(e) => setForm({ ...form, china_costing_usd: +e.target.value })} /></Field>
        <Field label="Customer paid via Stripe/card?">
          <select className="input" value={form.paid_via_stripe ? 'yes' : 'no'}
            onChange={(e) => setForm({ ...form, paid_via_stripe: e.target.value === 'yes' })}>
            <option value="no">No — bank transfer / other</option>
            <option value="yes">Yes — Stripe / card (3% fee applies)</option>
          </select>
        </Field>

        <div className="col-span-2 flex justify-end gap-3 mt-2">
          <button type="submit" disabled={saving}
            className="bg-heading text-white px-5 py-2 rounded-lg font-semibold disabled:opacity-50">
            {saving ? 'Saving…' : 'Save Order'}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-gray-500 font-medium">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}
