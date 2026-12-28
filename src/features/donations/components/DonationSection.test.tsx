import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../../../shared/api/httpClient';
import { DonationSection, grossUpForFees } from './DonationSection';

const { startCheckoutMock } = vi.hoisted(() => ({
  startCheckoutMock: vi.fn(),
}));

vi.mock('../api/donationsApi', () => ({
  donationsApi: { startCheckout: startCheckoutMock },
}));

// window.location.assign is not implemented in jsdom.
const assignMock = vi.fn();
beforeEach(() => {
  startCheckoutMock.mockReset();
  assignMock.mockReset();
  Object.defineProperty(window, 'location', {
    writable: true,
    value: { ...window.location, assign: assignMock },
  });
});

afterEach(() => {
  cleanup();
});

describe('DonationSection', () => {
  it('shows the credited message for logged-in users', () => {
    render(<DonationSection isLoggedIn />);
    expect(screen.getByText(/credited to your account/i)).toBeInTheDocument();
  });

  it('shows the anonymous message for logged-out users', () => {
    render(<DonationSection isLoggedIn={false} />);
    expect(screen.getByText(/donating anonymously/i)).toBeInTheDocument();
  });

  it('starts with the Donate button enabled on the default preset', () => {
    render(<DonationSection isLoggedIn={false} />);
    expect(screen.getByRole('button', { name: /donate/i })).toBeEnabled();
  });

  it('shows $1, $5, and $25 presets and starts on $5', () => {
    render(<DonationSection isLoggedIn={false} />);
    for (const label of ['$1', '$5', '$25']) {
      expect(screen.getByRole('button', { name: label })).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: '$5' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('honours a valid initial preset from the URL, including $1', async () => {
    startCheckoutMock.mockResolvedValue('https://checkout.stripe.com/c/pay/cs_test');
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} initialPresetCents={100} />);
    expect(screen.getByRole('button', { name: '$1' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(screen.getByRole('button', { name: /^donate$/i }));
    expect(startCheckoutMock).toHaveBeenCalledWith(100);
  });

  it('allows exactly $1 but not $0.99 as a custom amount', async () => {
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    const input = screen.getByLabelText(/custom donation amount/i);
    const donate = screen.getByRole('button', { name: /^donate$/i });

    await user.type(input, '0.99');
    expect(donate).toBeDisabled();
    await user.clear(input);
    await user.type(input, '1');
    expect(donate).toBeEnabled();
  });

  it('adds the processing fee to the amount sent to checkout when covered', async () => {
    startCheckoutMock.mockResolvedValue('https://checkout.stripe.com/c/pay/cs_test');
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);

    await user.click(screen.getByRole('checkbox', { name: /cover the processing fee/i }));
    const expectedTotal = grossUpForFees(500);
    expect(expectedTotal).toBe(546);
    expect(screen.getByText('$5.46')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^donate$/i }));
    expect(startCheckoutMock).toHaveBeenCalledWith(546);
  });

  it('keeps Donate disabled when the fee pushes the total over the maximum', async () => {
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    await user.click(screen.getByRole('checkbox', { name: /cover the processing fee/i }));
    await user.type(screen.getByLabelText(/custom donation amount/i), '1000');
    expect(screen.getByRole('button', { name: /^donate$/i })).toBeDisabled();
    expect(screen.getByText(/exceeds the \$1,000\.00 maximum/i)).toBeInTheDocument();
  });

  it('keeps Donate disabled for invalid custom amounts', async () => {
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    const input = screen.getByLabelText(/custom donation amount/i);
    const donate = screen.getByRole('button', { name: /donate/i });

    // Empty input falls back to the selected ($5) preset, which is valid,
    // so it is the one value that leaves Donate enabled.
    // Note: browsers reject letters in a type="number" input, so typing
    // "abc" leaves the field empty — which falls back to the selected
    // preset ($5, valid) exactly like the reference implementation, and
    // Donate stays enabled.
    const invalidValues = ['0', '0.50', '1000.01'];
    for (const value of invalidValues) {
      await user.clear(input);
      await user.type(input, value);
      expect(donate).toBeDisabled();
    }

    // "abc" is silently rejected by the browser → preset fallback, enabled.
    await user.clear(input);
    await user.type(input, 'abc');
    expect((input as HTMLInputElement).value).toBe('');
    expect(donate).toBeEnabled();
  });

  it('redirects the browser to the Stripe URL returned by the backend', async () => {
    startCheckoutMock.mockResolvedValue('https://checkout.stripe.com/c/pay/cs_test');
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    await user.click(screen.getByRole('button', { name: /donate/i }));

    expect(startCheckoutMock).toHaveBeenCalledWith(500);
    expect(assignMock).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_test');
  });

  it('shows an error and re-enables the button when checkout fails', async () => {
    startCheckoutMock.mockRejectedValue(new Error('502'));
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    await user.click(screen.getByRole('button', { name: /donate/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);
    expect(screen.getByRole('button', { name: /donate/i })).toBeEnabled();
  });

  it('tells the user how long to wait when checkout is rate limited', async () => {
    startCheckoutMock.mockRejectedValue(
      new ApiError(429, 'POST', '/donations/checkout', '', 42)
    );
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    await user.click(screen.getByRole('button', { name: /donate/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/try again in 42 seconds/i);
    expect(screen.getByRole('button', { name: /donate/i })).toBeEnabled();
  });

  it('resets the loading state when the page is restored via Back', async () => {
    startCheckoutMock.mockResolvedValue('https://checkout.stripe.com/c/pay/cs_test');
    const user = userEvent.setup();
    render(<DonationSection isLoggedIn={false} />);
    await user.click(screen.getByRole('button', { name: /donate/i }));
    expect(screen.getByRole('button', { name: /redirecting to stripe/i })).toBeDisabled();

    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));

    expect(await screen.findByRole('button', { name: /^donate$/i })).toBeEnabled();
  });
});
