import './globals.css';
import Link from 'next/link';

export const metadata = {
  title: 'Packaging ERP',
  description: 'Orders, CSRs, China costing, expenses, salaries & profit — in one place.',
};

const NAV = [
  { href: '/', label: 'Dashboard' },
  { href: '/orders', label: 'Orders' },
  { href: '/customers', label: 'Customers' },
  { href: '/csrs', label: 'CSRs' },
  { href: '/china-payments', label: 'China Payments' },
  { href: '/expenses', label: 'Expenses & Salaries' },
  { href: '/monthly', label: 'Monthly Performance' },
  { href: '/settings', label: 'Settings' },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="flex min-h-screen">
          <aside className="w-60 bg-surface border-r border-gray-100 p-4 hidden md:block">
            <div className="section-heading text-xl mb-6 px-2">Packaging ERP</div>
            <nav className="space-y-1">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="block px-3 py-2 rounded-lg text-sm text-ink hover:bg-headingLight transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>
          <main className="flex-1 p-4 md:p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
