import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const adminApi = vi.hoisted(() => ({
  getDonationStats: vi.fn(),
  getAccountCount: vi.fn(),
  getDraftStats: vi.fn(),
}));

vi.mock('../api/adminApi', () => ({ adminApi }));

import { StatsCards } from './StatsCards';

const draftStats = {
  pyramid: { gameType: 'pyramid', totalGames: 10, gamesCompleted: 4 },
  classic: { gameType: 'classic', totalGames: 100, gamesCompleted: 40 },
  burn: { gameType: 'burn', totalGames: 5, gamesCompleted: 1 },
};

function mockStatsFor(type: string) {
  return Promise.resolve(draftStats[type as keyof typeof draftStats]);
}

describe('StatsCards', () => {
  beforeEach(() => {
    adminApi.getDonationStats.mockReset();
    adminApi.getAccountCount.mockReset();
    adminApi.getDraftStats.mockReset();
  });

  it('renders total accounts, monthly donations, and per-format game counts', async () => {
    adminApi.getDonationStats.mockResolvedValue({ totalDonatedCents: 5000, currentMonthlyCents: 4000 });
    adminApi.getAccountCount.mockResolvedValue(42);
    adminApi.getDraftStats.mockImplementation(mockStatsFor);

    render(<StatsCards supportRequests={[]} />);

    await waitFor(() => expect(screen.getByText('42')).toBeInTheDocument());
    expect(screen.getByText('$50.00')).toBeInTheDocument();
    expect(screen.getByText('$40.00')).toBeInTheDocument();
    expect(screen.getByText('Classic (100)')).toBeInTheDocument();
    expect(screen.getByText('40 completed')).toBeInTheDocument();
    expect(screen.getByText('Burn (5)')).toBeInTheDocument();
    expect(adminApi.getDraftStats).toHaveBeenCalledWith('pyramid');
    expect(adminApi.getDraftStats).toHaveBeenCalledWith('classic');
    expect(adminApi.getDraftStats).toHaveBeenCalledWith('burn');
    // The donut centre shows the sum of all total games.
    expect(screen.getByText('115')).toBeInTheDocument();
  });

  it('keeps working cards when one stats endpoint fails', async () => {
    adminApi.getDonationStats.mockResolvedValue({ totalDonatedCents: 5000, currentMonthlyCents: 4000 });
    adminApi.getAccountCount.mockRejectedValue(new Error('Endpoint missing'));
    adminApi.getDraftStats.mockImplementation(mockStatsFor);

    render(<StatsCards supportRequests={[]} />);

    await waitFor(() => expect(screen.getByText('Classic (100)')).toBeInTheDocument());
    expect(screen.getAllByText('Total Donated').length).toBeGreaterThan(0);
    expect(screen.getByRole('alert')).toHaveTextContent('Endpoint missing');
  });
});
