import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { HERO_IMAGE } from '../../data/portalCatalog';
import { portalPost } from '../../lib/api';
import type { PortalCustomerUser, SupportInquiry } from '../../types/erp';
import EthiopiaExplorerMap, { type MapLocationPreset } from './EthiopiaExplorerMap';

interface SupportPagesViewProps {
  customer: PortalCustomerUser | null;
  initialTab?: 'about' | 'contact' | 'faq';
}

const FAQS = [
  {
    q: 'How do ETB payments and foreign currency rates work?',
    a: 'All tour packages, domestic flights, hotels, and vehicle rentals on Hibir Travel are displayed transparently in Ethiopian Birr (ETB). Ethiopian residents may settle via bank transfer or Telebirr/CBE, while international guests may pay online or upon arrival in Addis Ababa.',
  },
  {
    q: 'Do you assist with Ethiopian e-Visa applications and domestic park permits?',
    a: 'Yes. Once you reserve any itinerary, our Addis Ababa concierge provides complete guidance for Ethiopian e-Visa approvals, Simien and Bale national park permits, and Afar regional clearances for Danakil expeditions.',
  },
  {
    q: 'Are flights included between Addis Ababa, Lalibela, Bahir Dar, and Gondar?',
    a: 'Multi-region northern circuit packages include coordinated Ethiopian Airlines domestic segments unless specified otherwise, and you can also reserve standalone domestic or international tickets under Flights & Cars.',
  },
  {
    q: 'Can we customize a private itinerary or corporate group departure?',
    a: 'Absolutely. Use our Contact form to share your preferred dates, party size, and hotel tier, and a dedicated Hibir Travel specialist will prepare a tailored ETB proposal within 24 hours.',
  },
];

const OFFICE_MAP_PRESETS: MapLocationPreset[] = [
  {
    id: 'office-addis-hq',
    label: 'Addis Ababa HQ',
    subtitle: 'Bole Road · Main Operations Hub',
    searchQuery: 'Bole Road, Addis Ababa, Ethiopia',
  },
  {
    id: 'office-bahir-dar',
    label: 'Bahir Dar Lake Tana Desk',
    subtitle: 'Amhara Region · Northern Lakes',
    searchQuery: 'Bahir Dar, Ethiopia',
  },
  {
    id: 'office-lalibela',
    label: 'Lalibela Field Office',
    subtitle: 'Amhara Region · Heritage Operations',
    searchQuery: 'Lalibela, Ethiopia',
  },
  {
    id: 'office-hawassa',
    label: 'Hawassa Rift Valley Desk',
    subtitle: 'Sidama Region · Southern Circuit',
    searchQuery: 'Hawassa, Ethiopia',
  },
];

export default function SupportPagesView({
  customer,
  initialTab = 'about',
}: SupportPagesViewProps) {
  const [tab, setTab] = useState<'about' | 'contact' | 'faq'>(initialTab);
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  const [name, setName] = useState(customer?.fullName ?? '');
  const [email, setEmail] = useState(customer?.email ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '+251 ');
  const [topic, setTopic] = useState<SupportInquiry['topic']>('General Inquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticketCode, setTicketCode] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await portalPost<{ ok: boolean; ticketCode: string }>('/api/portal/support', {
        name,
        email,
        phone,
        topic,
        message,
      });
      setTicketCode(res.ticketCode);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-6 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-warn-text">
            Hibir Travel Concierge
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {tab === 'about'
              ? 'About Hibir Travel'
              : tab === 'contact'
              ? 'Contact Our Travel Advisors'
              : 'Customer Support & FAQs'}
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-line bg-surface-alt p-1">
          {(
            [
              { id: 'about', label: 'About Us' },
              { id: 'contact', label: 'Contact Us' },
              { id: 'faq', label: 'Customer Support' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                tab === item.id
                  ? 'bg-accent text-accent-contrast shadow-sm'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* ABOUT US */}
      {tab === 'about' && (
        <div className="mt-10 space-y-12">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-6">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Local Ethiopian Expertise With Global Hospitality Standards
              </h2>
              <p className="text-base leading-relaxed text-muted">
                Headquartered on Bole Road in Addis Ababa with regional desks in Bahir Dar,
                Lalibela, and Hawassa, Hibir Travel connects curious travelers with Ethiopia’s
                3,000-year heritage, dramatic Rift Valley geology, and warm hospitality.
              </p>
              <p className="text-base leading-relaxed text-muted">
                Whether you are trekking the Simien escarpment, descending into the Danakil
                Depression, or booking a corporate retreat, our certified guides and private 4x4
                fleet guarantee dependable ground logistics from airport touchdown to departure.
              </p>

              <div className="grid grid-cols-3 gap-4 border-t border-line pt-6">
                <div>
                  <p className="font-display text-2xl font-extrabold text-ink tabular-nums">
                    4
                  </p>
                  <p className="text-xs font-medium text-muted">Ethiopian Regional Desks</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-ok-text tabular-nums">
                    24/7
                  </p>
                  <p className="text-xs font-medium text-muted">Trip Assistance Desk</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-extrabold text-warn-text tabular-nums">
                    100%
                  </p>
                  <p className="text-xs font-medium text-muted">Transparent ETB Pricing</p>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-line bg-black lg:col-span-6">
              <img
                src={HERO_IMAGE}
                alt="Simien Mountains Ethiopian Expedition"
                referrerPolicy="no-referrer"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-line bg-surface p-6">
              <Compass className="h-6 w-6 text-ok-text" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">
                Certified Cultural & Wildlife Guides
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Multilingual historians, highland naturalists, and Afar expedition specialists who
                bring every region alive safely.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-6">
              <ShieldCheck className="h-6 w-6 text-ok-text" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">
                Modern Expedition Fleet
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Well-maintained Toyota Land Cruisers, VIP minivans, and Coaster buses inspected
                before every departure.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-surface p-6">
              <Clock className="h-6 w-6 text-ok-text" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">
                Dedicated Local Support
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Immediate on-the-ground help in Addis Ababa, Lalibela, Bahir Dar, and Hawassa for
                seamless flight or itinerary changes.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* CONTACT US */}
      {tab === 'contact' && (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-5">
            <div className="rounded-2xl border border-line bg-surface p-7 text-ink">
              <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
                Direct Offices
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">Reach Hibir Travel</h2>
              <ul className="mt-6 space-y-4 text-sm text-ink-3">
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-ok-text" />
                  <div>
                    <p className="font-semibold text-ink">Addis Ababa HQ</p>
                    <p>Bole Road, Friendship Building Suite 402</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-ok-text" />
                  <div>
                    <p className="font-semibold text-ink">24/7 Traveler Hotline</p>
                    <p className="tabular-nums">+251 116 629 100</p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 shrink-0 text-ok-text" />
                  <div>
                    <p className="font-semibold text-ink">Concierge Email</p>
                    <p>concierge@hibirethiopia.com</p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="rounded-xl border border-line bg-surface-alt p-6">
              <h3 className="font-display text-base font-bold text-ink">
                Regional Support Desks
              </h3>
              <p className="mt-2 text-sm text-muted">
                Bahir Dar Lake Tana Desk · Lalibela Field Office · Hawassa Rift Valley Desk
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-7 lg:col-span-7">
            {ticketCode ? (
              <div className="space-y-4 py-6">
                <div className="flex items-start gap-3 rounded-xl border border-ok-border/35 bg-ok-bg/60 p-5">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-ok-text" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-ink">
                      Inquiry Received
                    </h3>
                    <p className="mt-1 text-sm text-ink-3">
                      Support Ticket:{' '}
                      <strong className="font-mono text-ink">{ticketCode}</strong>. A Hibir
                      Travel advisor will reply to your email shortly.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTicketCode('')}
                  className="rounded-lg border border-line-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink-2 hover:bg-surface-hover"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h2 className="font-display text-xl font-bold text-ink">
                  Send Us a Message
                </h2>
                {error && (
                  <div className="rounded-lg border border-bad-border/35 bg-bad-bg/60 px-3.5 py-2.5 text-sm text-bad-text">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+251 911 000 000"
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                      Topic
                    </label>
                    <select
                      value={topic}
                      onChange={(e) => setTopic(e.target.value as SupportInquiry['topic'])}
                      className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
                    >
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Tour Customization">Tour Customization</option>
                      <option value="Booking Support">Booking Support</option>
                      <option value="Group & Corporate">Group & Corporate Retreat</option>
                      <option value="Feedback">Feedback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-muted">
                    How Can We Help?
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your preferred travel dates, group size, or question..."
                    className="w-full rounded-lg border border-line-strong bg-surface-alt px-3 py-2.5 text-sm text-ink placeholder:text-subtle focus:border-accent focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-accent-contrast transition-colors hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting ? 'Sending...' : 'Submit Support Request'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-12">
            <EthiopiaExplorerMap
              eyebrow="Visit Our Offices"
              title="Hibir Travel Addis Ababa HQ & Regional Desks"
              description="Locate our Bole Road headquarters in Addis Ababa or preview regional support desks across Ethiopia."
              presets={OFFICE_MAP_PRESETS}
              enableSearch={false}
              enableRouteFromAddis={true}
              mapHeightClass="h-[320px]"
            />
          </div>
        </div>
      )}

      {/* CUSTOMER SUPPORT / FAQS */}
      {tab === 'faq' && (
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-8">
            {FAQS.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div
                  key={item.q}
                  className="overflow-hidden rounded-xl border border-line bg-surface"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-base font-bold text-ink">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-muted transition-transform ${
                        open ? 'rotate-180 text-ok-text' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="border-t border-line px-5 py-4 text-sm leading-relaxed text-ink-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-line bg-surface p-6 text-ink">
              <p className="text-xs font-semibold uppercase tracking-widest text-warn-text">
                Need Immediate Help?
              </p>
              <h3 className="mt-2 font-display text-xl font-bold text-ink">
                Talk to Our Support Desk
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Already have a booking reference and need to adjust dates or passenger details?
              </p>
              <button
                type="button"
                onClick={() => setTab('contact')}
                className="mt-5 w-full rounded-lg bg-accent py-2.5 text-sm font-semibold text-accent-contrast hover:bg-accent-hover"
              >
                Open Contact Form
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
