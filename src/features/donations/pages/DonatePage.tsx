import { useSearchParams } from 'react-router-dom';
import { Footer } from '../../../shared/components/layout/Footer';
import { Header } from '../../../shared/components/layout/Header';
import { useAuth } from '../../auth/AuthContext';
import { DonationSection } from '../components/DonationSection';

/**
 * Donation page at /donate. Also the Stripe cancel URL target: when the
 * user backs out of Hosted Checkout they land back here with the form
 * fully usable again.
 */
export function DonatePage() {
  const { account } = useAuth();
  const [searchParams] = useSearchParams();
  const presetParam = Number(searchParams.get('preset'));
  const initialPresetCents = Number.isInteger(presetParam) && presetParam > 0 ? presetParam : undefined;

  return (
    <div className="font-body-md text-body-md bg-surface-dim min-h-screen">
      <Header />
      <main className="pt-16">
        <DonationSection isLoggedIn={account != null} initialPresetCents={initialPresetCents} />
      </main>
      <Footer />
    </div>
  );
}
