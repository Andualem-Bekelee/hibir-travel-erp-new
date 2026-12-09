import { AlertCircle, CheckCircle2, Clock, MinusCircle } from 'lucide-react';

type Tone = 'success' | 'warning' | 'danger' | 'neutral';

const POSITIVE = new Set([
  'Won',
  'Active',
  'Ticketed',
  'Paid',
  'Checked Out',
  'Checked In',
  'Completed',
  'Available',
  'Present',
  'Approved',
  'Verified',
  'Received',
  'Converted',
  'Sent',
  'On Tour',
]);

const WARNING = new Set([
  'Proposal Sent',
  'Qualified',
  'Reserved',
  'Confirmed',
  'Partial',
  'Scheduled',
  'In Progress',
  'On Trip',
  'Pending',
  'Processing',
  'Requested',
  'Ordered',
  'Pending Review',
  'Queued',
  'Seasonal',
  'Leave',
]);

const DANGER = new Set([
  'Lost',
  'Cancelled',
  'Refunded',
  'Unpaid',
  'Overdue',
  'Maintenance',
  'Absent',
  'Rejected',
  'Declined',
  'Inactive',
]);

export function resolveTone(status: string): Tone {
  if (POSITIVE.has(status)) return 'success';
  if (DANGER.has(status)) return 'danger';
  if (WARNING.has(status)) return 'warning';
  return 'neutral';
}

export function StatusText({ status }: { status: string }) {
  const tone = resolveTone(status);

  const colorClass =
    tone === 'success'
      ? 'text-ok-text'
      : tone === 'warning'
        ? 'text-warn-text'
        : tone === 'danger'
          ? 'text-bad-text'
          : 'text-muted';

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? Clock
        : tone === 'danger'
          ? AlertCircle
          : MinusCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
