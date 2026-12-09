import { Mail, MapPin, Phone } from 'lucide-react';
import type { PortalPage } from './PortalNavbar';

interface PortalFooterProps {
  onNavigate: (page: PortalPage, supportTab?: 'about' | 'contact' | 'faq') => void;
  onOpenErp?: () => void;
  onOpenForeignBranch?: () => void;
}

export default function PortalFooter({ onNavigate, onOpenErp, onOpenForeignBranch }: PortalFooterProps) {
  return (
    <footer className="border-t border-line bg-header text-muted">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#B2D235]/45 bg-surface-elevated p-1.5">
                <img
                  src="/assets/aistudio/hibir-logo_ea574db4.png"
                  alt="ሂብር ኢትዮጵያ ጉዞዎች logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-display text-lg font-bold text-ink">
                ሂብር <span className="text-ok-text">ኢትዮጵያ ጉዞዎች</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted">
              Curated Ethiopian expeditions, boutique lodges, domestic and international flights,
              and private 4x4 journeys operated from Addis Ababa.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-warn-text">
              Explore Services
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tours')}
                  className="transition-colors hover:text-ink"
                >
                  Tour Packages
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('hotels')}
                  className="transition-colors hover:text-ink"
                >
                  Hotels & Eco-Lodges
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('flights-cars')}
                  className="transition-colors hover:text-ink"
                >
                  Flight Search
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('flights-cars')}
                  className="transition-colors hover:text-ink"
                >
                  4x4 Car Rentals
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-warn-text">
              Company & Support
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support', 'about')}
                  className="transition-colors hover:text-ink"
                >
                  About Hibir Travel
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support', 'contact')}
                  className="transition-colors hover:text-ink"
                >
                  Contact Our Advisors
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('support', 'faq')}
                  className="transition-colors hover:text-ink"
                >
                  Customer Support & FAQs
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('bookings')}
                  className="transition-colors hover:text-ink"
                >
                  My Booking History
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-warn-text">
              Addis Ababa Headquarters
            </h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>Bole Road, Friendship Building Suite 402, Addis Ababa, Ethiopia</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-accent" />
                <span className="tabular-nums">+251 116 629 100</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-accent" />
                <span>concierge@hibirethiopia.com</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-line pt-8 text-xs text-subtle sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} ሂብር ኢትዮጵያ ጉዞዎች · Hibir Travel & Tours Ethiopia. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-3">
            <p>Transparent ETB Pricing · Licensed Ethiopian Tour Operator</p>
            {onOpenForeignBranch && (
              <button
                type="button"
                onClick={onOpenForeignBranch}
                className="rounded-lg bg-[#B2D235] px-3.5 py-1.5 font-bold text-black transition-colors hover:bg-[#C3E04B]"
              >
                Foreign Branch Portal
              </button>
            )}
            {onOpenErp && (
              <button
                type="button"
                onClick={onOpenErp}
                className="rounded-lg border border-line-strong bg-surface-elevated px-3.5 py-1.5 font-semibold text-ink-2 transition-colors hover:border-accent hover:text-accent"
              >
                Staff ERP Portal
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
