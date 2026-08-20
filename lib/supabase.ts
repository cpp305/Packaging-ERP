import { createClient } from '@supabase/supabase-js';

// These two values come from your Supabase project → Settings → API.
// They are safe to expose in the browser: the real protection is the
// Row Level Security policies defined in supabase/schema.sql.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Role = 'admin' | 'csr' | 'accounts' | 'production' | 'management';

export async function getCurrentProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  return profile;
}

// Central place all currency math happens — pages call these, never
// re-implement the formulas themselves (this is what prevents the
// double-counting issues we flagged in planning).
export function calcStripeFee(grossSaleUsd: number, paidViaStripe: boolean) {
  return paidViaStripe ? round2(grossSaleUsd * 0.03) : 0;
}

export function calcNetSale(grossSaleUsd: number, paidViaStripe: boolean) {
  return round2(grossSaleUsd - calcStripeFee(grossSaleUsd, paidViaStripe));
}

export function calcDueBalance(orderAmountUsd: number, totalPaymentsUsd: number) {
  return round2(orderAmountUsd - totalPaymentsUsd);
}

export function pkrToUsd(pkr: number, rate: number) {
  return rate ? round2(pkr / rate) : 0;
}

export function usdToPkr(usd: number, rate: number) {
  return round2(usd * rate);
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}
