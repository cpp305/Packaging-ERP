'use client';

import { useEffect, useState } from 'react';
import { supabase, calcStripeFee, calcNetSale, calcDueBalance } from '../../lib/supabase';
import Link from 'next/link';

type OrderRow = {
  id: string;
  job_no: string;
  order_date: string;
  style: string;
  order_quantity: number;
  order_amount_usd: number;
  paid_via_stripe: boolean;
  china_costing_usd: number;
  customers: { name: string } | null;
  csrs: { name: string } | null;
  customer_payments: { amount_usd: number }[];
  production_payments: { status: string }[];
  shipping_payments: { status: string }[];
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [csrFilter, setCsrFilter] = useState<string>('all');

  useEffect(() => {
    loadOrders();
  }, []);

  async function loadOrders() {
    setLoading(true);
    // One query pulls the order plus everything needed to calculate
    // Due Balance, Stripe Fee, Net Sale, and payment status client-side —
    // the *source of truth* formulas still live in lib/supabase.ts and
    // in the order_financials SQL view for reporting.
    const { data, error } = await supabase
      .from('orders')
      .select(`
        id, job_no, order_date, style, order_quantity, order_amount_usd,
        paid_via_stripe, china_costing_usd,
        customers ( name ),
        csrs ( name ),
        customer_payments ( amount_usd ),
        production_payments ( status ),
        shipping_payments ( status )
      `)
      .order('order_date', { ascending: false });

    if (error) {
      console.error(error);
    } else {
      setOrders((data as any) ?? []);
    }
    setLoading(false);
  }

  const filtered = orders.filter(
    (o) => csrFilter === 'all' || o.csrs?.name === csrFilter
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl">Orders</h1>
        <Link
          href="/orders/new"
          className="bg-heading text-white px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90"
        >
          + New Order
        </Link>
      </div>

      <div className="card overflow-x-auto">
        {loading ? (
          <p className="text-sm text-gray-500">Loading orders…</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="py-2 pr-4">Job No.</th>
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Client</th>
                <th className="py-2 pr-4">CSR</th>
                <th className="py-2 pr-4">Qty</th>
                <th className="py-2 pr-4">Order Amt (USD)</th>
                <th className="py-2 pr-4">Stripe Fee</th>
                <th className="py-2 pr-4">Net Sale</th>
                <th className="py-2 pr-4">Due Balance</th>
                <th className="py-2 pr-4">Production</th>
                <th className="py-2 pr-4">Shipping</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => {
                const totalPaid = (o.customer_payments || []).reduce(
                  (sum, p) => sum + Number(p.amount_usd), 0
                );
                const stripeFee = calcStripeFee(o.order_amount_usd, o.paid_via_stripe);
                const netSale = calcNetSale(o.order_amount_usd, o.paid_via_stripe);
                const dueBalance = calcDueBalance(o.order_amount_usd, totalPaid);
                const prodStatus = o.production_payments?.[0]?.status ?? 'Unpaid';
                const shipStatus = o.shipping_payments?.[0]?.status ?? 'Unpaid';

                return (
                  <tr key={o.id} className="border-b border-gray-50 hover:bg-surfaceMuted">
                    <td className="py-2 pr-4 font-medium">
                      <Link href={`/orders/${o.id}`} className="hover:underline">
                        {o.job_no}
                      </Link>
                    </td>
                    <td className="py-2 pr-4">{o.order_date}</td>
                    <td className="py-2 pr-4">{o.customers?.name}</td>
                    <td className="py-2 pr-4">{o.csrs?.name}</td>
                    <td className="py-2 pr-4">{o.order_quantity}</td>
                    <td className="py-2 pr-4">${o.order_amount_usd.toLocaleString()}</td>
                    <td className="py-2 pr-4">${stripeFee.toLocaleString()}</td>
                    <td className="py-2 pr-4">${netSale.toLocaleString()}</td>
                    <td className="py-2 pr-4">
                      {dueBalance > 0 ? (
                        <span className="badge-due">${dueBalance.toLocaleString()}</span>
                      ) : (
                        <span className="text-green-600">Settled</span>
                      )}
                    </td>
                    <td className="py-2 pr-4">
                      <span className={prodStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid'}>
                        {prodStatus}
                      </span>
                    </td>
                    <td className="py-2 pr-4">
                      <span className={shipStatus === 'Paid' ? 'badge-paid' : 'badge-unpaid'}>
                        {shipStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
