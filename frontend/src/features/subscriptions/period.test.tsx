import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SubscriptionStatusTag } from './components/SubscriptionStatusTag';
import { notStartedYet } from './period';

describe('Gói chưa tới ngày bắt đầu (Q24i)', () => {
  afterEach(() => vi.useRealTimers());

  it('so startsOn với hôm nay theo giờ Việt Nam', () => {
    // 23:30 ngày 17/12 giờ UTC là 06:30 ngày 18/12 giờ Việt Nam
    vi.useFakeTimers({ now: new Date('2026-12-17T23:30:00Z'), toFake: ['Date'] });
    expect(notStartedYet({ status: 'ACTIVE', startsOn: '2026-12-18' })).toBe(false);
    expect(notStartedYet({ status: 'ACTIVE', startsOn: '2026-12-19' })).toBe(true);
    expect(notStartedYet({ status: 'FROZEN', startsOn: '2026-12-19' })).toBe(false);
  });

  it('nhãn ghi Chưa bắt đầu kèm ngày', () => {
    vi.useFakeTimers({ now: new Date('2026-12-18T03:00:00Z'), toFake: ['Date'] });
    render(<SubscriptionStatusTag sub={{ status: 'ACTIVE', startsOn: '2027-01-10' }} />);
    expect(screen.getByText('Chưa bắt đầu, từ 10/01/2027')).toBeInTheDocument();
  });
});
