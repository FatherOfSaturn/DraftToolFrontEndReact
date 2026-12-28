import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Header } from '../../../shared/components/layout/Header';
import { Footer } from '../../../shared/components/layout/Footer';
import { FAVORITE_CUBES } from '../../../shared/lib/favoriteCubes';
import creatorPortrait from '../../../shared/assets/CreatorPortrait.png';

/**
 * Marketing/landing page. Newsletter signup and the footer's social/scroll
 * links are intentionally inert placeholders — there's no backend support
 * for them yet. Donation tiers link to /donate.
 */
export function HomePage() {
  const { hash } = useLocation();

  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  return (
    <div className="font-body-md text-body-md bg-surface-dim min-h-screen">
      <Header />
      <main className="pt-16">
        <HeroSection />
        <ExperienceSection />
        <FavoriteCubesSection />
        <DataPrivacySection />
        <ArchitectSection />
        <DonationSection />
      </main>
      <Footer />
    </div>
  );
}

function HeroSection() {
  return (
    <section className="relative min-h-[70vh] md:min-h-[921px] flex items-center justify-center overflow-hidden px-margin-mobile md:px-margin-desktop">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-surface-dim/50 to-surface-dim" />
      <div className="relative z-10 text-center max-w-4xl">
        <div className="inline-flex items-center gap-xs px-md py-xs rounded-full glass-panel mb-md border border-primary/30">
          <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary">
            A Faster Way to Draft Cubes
          </span>
        </div>
        <h2 className="font-display text-display text-on-surface mb-md leading-tight">
          Welcome to  <span className="text-primary italic">Pyramid Draft</span>
        </h2>
        <p className="font-body-lg text-body-lg text-on-surface-variant mb-xl max-w-2xl mx-auto">
          A side Project by a Magic player who wanted a faster way to draft cubes, and also take on a
          new side project. If you are visiting to see how the site functions, I recommend clicking{' '}
          <Link
            className="text-primary underline underline-offset-2 hover:text-primary/80 transition-colors"
            to={`/draft-setup?cubeID=${encodeURIComponent(FAVORITE_CUBES[0].cubeID)}`}
          >
            here
          </Link>{' '}
          and just create a lobby. You can open two tabs and play for both.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-md">
          <Link
            className="group relative px-xl py-md bg-primary text-on-primary font-headline-md rounded-xl overflow-hidden hover:scale-105 transition-all inline-block"
            to="/draft-selection"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            Explore Draft Types
          </Link>
          <a
            className="px-xl py-md glass-panel text-primary font-headline-md rounded-xl hover:bg-surface-container-highest/30 transition-all"
            href="#experience"
          >
            Background Information
          </a>
        </div>
      </div>
      <div className="absolute top-1/4 left-10 w-32 h-32 bg-primary/10 rounded-full blur-3xl mana-pulse" />
      <div
        className="absolute bottom-1/4 right-10 w-48 h-48 bg-secondary/10 rounded-full blur-3xl mana-pulse"
        style={{ animationDelay: '-2s' }}
      />
    </section>
  );
}

function ExperienceSection() {
  return (
    <section id="experience" className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
      <div className="mb-xl text-center">
        <h3 className="font-display text-headline-lg text-on-surface mb-xs">A Few Useful Tools</h3>
        <div className="w-24 h-1 bg-primary mx-auto rounded-full opacity-50" />
      </div>
      <div className="grid grid-cols-12 gap-gutter max-w-7xl mx-auto">
        {/* Main Feature */}
        <div className="col-span-12 md:col-span-8 glass-panel rounded-2xl p-lg flex flex-col justify-end relative overflow-hidden group min-h-[280px] md:min-h-[400px]">
          <div
            className="absolute inset-0 z-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-110"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1604079628040-94301bb21b91?w=1200&q=80')",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-dim via-surface-dim/40 to-transparent" />
          <div className="relative z-10">
            <h4 className="font-headline-lg text-on-surface mb-sm">The Unique Draft Experience</h4>
            <p className="font-body-md text-on-surface-variant max-w-md">
              The Namesake of the site, the Pyramid Draft is a unique drafting experience that is fun to experience in person, but a pain to set up. A small tool was set up to draft, and the rest of the features spiraled out of control.
            </p>
          </div>
        </div>

        {/* Streamline */}
        <div className="col-span-12 md:col-span-4 glass-panel rounded-2xl p-md hover-lift border-primary/10 hover:border-primary/40 transition-all">
          <span className="material-symbols-outlined text-secondary text-4xl mb-md">auto_fix_high</span>
          <h4 className="font-headline-md text-on-surface mb-sm">Streamline Your Draft</h4>
          <p className="font-body-md text-on-surface-variant">
            Quick way to get started with deck building, and a few useful analytics tools to get started fast.
          </p>
        </div>

        {/* Save Prior Drafts */}
        <div className="col-span-12 md:col-span-4 glass-panel rounded-2xl p-md hover-lift border-primary/10 hover:border-primary/40 transition-all">
          <span className="material-symbols-outlined text-primary text-4xl mb-md">cloud_sync</span>
          <h4 className="font-headline-md text-on-surface mb-sm">Save Your Prior Drafts</h4>
          <p className="font-body-md text-on-surface-variant">
            Accounts were created to take the annoyance out of remembering Game IDs and player names,
            and to make it easier to just save your progress. Create an account and all your prior
            drafts stay in one place.
          </p>
        </div>

        {/* Deckbuilder */}
        <div className="col-span-12 md:col-span-4 glass-panel rounded-2xl p-md hover-lift border-primary/10 hover:border-primary/40 transition-all">
          <span className="material-symbols-outlined text-tertiary text-4xl mb-md">dashboard</span>
          <h4 className="font-headline-md text-on-surface mb-sm">Built-In Deckbuilder</h4>
          <p className="font-body-md text-on-surface-variant">
            After your draft, build your deck directly in the browser. Filter, search, and organize your pool with built-in analytics.
          </p>
        </div>

        {/* Mulligan Simulator */}
        <div className="col-span-12 md:col-span-4 glass-panel rounded-2xl p-md hover-lift border-primary/10 hover:border-primary/40 transition-all">
          <span className="material-symbols-outlined text-error text-4xl mb-md">casino</span>
          <h4 className="font-headline-md text-on-surface mb-sm">Mulligan Simulator</h4>
          <p className="font-body-md text-on-surface-variant">
            Test your deck's opening hand consistency with probability calculations and interactive mulligan practice.
          </p>
        </div>
      </div>
    </section>
  );
}

function FavoriteCubesSection() {
  return (
    <section className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-container-low">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-xl">
          <span className="inline-block px-4 py-1 rounded-full bg-primary-container/10 border border-primary/20 text-primary font-label-sm text-label-sm mb-md uppercase tracking-widest">
            Featured Cubes
          </span>
          <h3 className="font-display text-headline-lg text-on-surface mb-xs">Favorite Cubes</h3>
          <p className="font-body-md text-on-surface-variant max-w-2xl mx-auto">
            Cubes that are personal favorites — friends of mine, or my own. I love playing all kinds of Magic but these I find particularly enjoyable to draft.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
          {FAVORITE_CUBES.map((cube) => (
            <Link
              key={cube.cubeID}
              to={`/draft-setup?cubeID=${encodeURIComponent(cube.cubeID)}`}
              className="glass-panel rounded-2xl p-lg flex flex-col h-full border-primary/10 hover:border-primary/40 hover:scale-[1.02] transition-all group"
            >
              <div className="w-14 h-14 rounded-xl bg-primary-container/20 border border-primary/30 flex items-center justify-center mb-md group-hover:scale-110 transition-transform">
                <span className="material-symbols-outlined text-primary text-3xl">{cube.icon}</span>
              </div>
              <h4 className="font-headline-md text-on-surface mb-sm">{cube.name}</h4>
              <p className="font-body-md text-on-surface-variant flex-grow">{cube.description}</p>
              <div className="mt-md flex items-center gap-xs text-primary font-label-md">
                Start Drafting
                <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition-transform">arrow_forward</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function DataPrivacySection() {
  return (
    <section id="privacy" className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-xl">
          <span className="material-symbols-outlined text-primary text-4xl mb-sm block">security</span>
          <h3 className="font-display text-headline-lg text-on-surface mb-xs">Data & Privacy</h3>
          <div className="w-24 h-1 bg-primary mx-auto rounded-full opacity-50" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
          <div className="glass-panel rounded-2xl p-lg">
            <h4 className="font-headline-md text-on-surface mb-md flex items-center gap-sm">
              <span className="material-symbols-outlined text-primary">info</span>
              What We Gather
            </h4>
            <ul className="space-y-3 text-on-surface-variant font-body-md">
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                <span><strong className="text-on-surface">Google account info</strong> (email, name, avatar) if you sign in via Google OAuth — we never see your password</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                <span><strong className="text-on-surface">Draft data</strong> — cube used, packs opened, picks made, and final deck lists</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                <span><strong className="text-on-surface">Cube preferences</strong> and configuration choices</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-primary text-sm mt-0.5">check_circle</span>
                <span><strong className="text-on-surface">Basic analytics</strong> — page visits, draft types used, aggregate usage patterns</span>
              </li>
            </ul>
          </div>

          <div className="glass-panel rounded-2xl p-lg">
            <h4 className="font-headline-md text-on-surface mb-md flex items-center gap-sm">
              <span className="material-symbols-outlined text-secondary">visibility</span>
              Why We Gather It
            </h4>
            <ul className="space-y-3 text-on-surface-variant font-body-md">
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-secondary text-sm mt-0.5">arrow_forward</span>
                <span><strong className="text-on-surface">Save drafts</strong> so you can revisit, build decks, and export later</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-secondary text-sm mt-0.5">arrow_forward</span>
                <span><strong className="text-on-surface">Find past games</strong> by account instead of needing to remember a Draft ID</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-secondary text-sm mt-0.5">arrow_forward</span>
                <span><strong className="text-on-surface">Future development of draft bot</strong> I won't be sharing the fact that you are a filthy blue player</span>
              </li>
              <li className="flex items-start gap-sm">
                <span className="material-symbols-outlined text-secondary text-sm mt-0.5">arrow_forward</span>
                <span><strong className="text-on-surface">Keep the page running</strong> to see what might break, where cracks are starting to show in the infrastructure</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="text-center text-on-surface-variant font-body-sm mt-lg max-w-2xl mx-auto">
          I don't sell or share your personal data. Google OAuth is used only for authentication — I request the minimum scope needed, I do NOT even want your data as I feel it makes more work for me to protect it.
        </p>
      </div>
    </section>
  );
}

function ArchitectSection() {
  return (
    <section id="backstory" className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-container-low relative overflow-hidden">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-xl relative z-10">
        <div className="w-full md:w-1/2">
          <div className="relative">
            <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
            <div className="relative aspect-square rounded-3xl overflow-hidden border border-outline-variant arcane-border">
              <img
                className="w-full h-full object-cover"
                alt="Portrait of the creator"
                src={creatorPortrait}
              />
            </div>
          </div>
        </div>
        <div className="w-full md:w-1/2">
          <h3 className="font-display text-display text-on-surface mb-md">Meet the Creator</h3>
          <p className="font-body-lg text-on-surface-variant mb-md italic">
            "It is impossible for a man to learn what he thinks he already knows." - Epictetus
          </p>
          <p className="font-body-md text-on-surface-variant mb-lg">
            I love Magic, writing code, and learning new things. This project has been something I've
            worked on for years — it started as a small tool to make drafting faster and grew from
            there. My life has gotten very busy, so I rebuilt the front-end from scratch in React. I
            used free-tier AI tools (Google Stitch and OpenCode) to brainstorm layouts, wireframes,
            and mockups and to help rework the front-end, but I personally built out the
            functionality, wired everything together, and polished it until it worked the way I
            wanted. My previous attempts felt rough, and this version feels a lot cleaner — it's
            something I'm proud of.
          </p>
          <div className="flex items-center gap-md">
            <a className="flex flex-col" href="https://github.com/FatherOfSaturn" target="_blank" rel="noopener noreferrer">
              <span className="font-label-sm text-label-sm text-primary uppercase">
                Follow me on GitHub
              </span>
              <span className="font-headline-md text-on-surface">@FatherOfSaturn</span>
            </a>
            <div className="h-10 w-[1px] bg-outline-variant" />
            <div className="flex gap-sm">
              <a href="https://github.com/FatherOfSaturn" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-primary/20 transition-all">
                <span className="material-symbols-outlined text-on-surface">public</span>
              </a>
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full glass-panel flex items-center justify-center hover:bg-primary/20 transition-all">
                <span className="material-symbols-outlined text-on-surface">history_edu</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute top-0 right-0 opacity-5 pointer-events-none transform translate-x-1/4 -translate-y-1/4 scale-150">
        <span className="material-symbols-outlined text-[400px] text-primary">filter_vintage</span>
      </div>
    </section>
  );
}

const TIERS = [
  {
    name: 'Basic',
    price: '$1',
    presetCents: 100,
    labelClass: 'font-label-sm text-label-sm text-tertiary block mb-xs uppercase',
    barClass: 'h-full bg-tertiary w-1/4 group-hover:w-full transition-all duration-500',
    highlighted: false,
  },
  {
    name: 'Supporter',
    price: '$5',
    presetCents: 500,
    labelClass: 'font-label-sm text-label-sm text-primary block mb-xs uppercase',
    barClass: 'h-full bg-primary w-1/2 group-hover:w-full transition-all duration-500',
    highlighted: true,
  },
  {
    name: 'Patron',
    price: '$25',
    presetCents: 2500,
    labelClass: 'font-label-sm text-label-sm text-secondary block mb-xs uppercase',
    barClass: 'h-full bg-secondary w-3/4 group-hover:w-full transition-all duration-500',
    highlighted: false,
  },
] as const;

function DonationSection() {
  return (
    <section id="donate" className="py-xl px-margin-mobile md:px-margin-desktop bg-surface-dim">
      <div className="max-w-4xl mx-auto glass-panel rounded-[2rem] p-xl text-center relative overflow-hidden glow-purple">
        <div className="relative z-10">
          <span className="material-symbols-outlined text-tertiary text-5xl mb-md">auto_awesome</span>
          <h3 className="font-display text-headline-lg text-on-surface mb-md">Support the Project</h3>
          <p className="font-body-md text-on-surface-variant mb-xl max-w-xl mx-auto">
            The site is a labor of love, kept alive through the generosity of the community. Your
            contributions directly fuel the development of new features, visualizations, and
            the servers that host the site.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-md mb-xl">
            {TIERS.map((tier) => (
              <Link
                key={tier.name}
                to={`/donate?preset=${tier.presetCents}`}
                className={
                  tier.highlighted
                    ? 'p-md rounded-xl bg-primary-container/20 border border-primary/50 hover:bg-primary-container/30 transition-all group relative'
                    : 'p-md rounded-xl glass-panel hover:bg-surface-container-highest/40 transition-all border border-outline-variant/30 group'
                }
              >
                {tier.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-xs py-1 bg-primary text-on-primary text-[10px] font-bold rounded uppercase">
                    Most Chosen
                  </div>
                )}
                <span className={tier.labelClass}>
                  {tier.name}
                </span>
                <span className="font-display text-headline-md text-on-surface">{tier.price}</span>
                <div className="mt-sm h-1 w-full bg-surface-container-highest rounded-full overflow-hidden">
                  <div className={tier.barClass} />
                </div>
              </Link>
            ))}
          </div>
          <Link
            to="/donate"
            className="inline-block px-xl py-md bg-tertiary text-on-tertiary font-headline-md rounded-xl hover:shadow-[0_0_30px_var(--glow-tertiary-soft)] transition-all"
          >
            Donate via Stripe
          </Link>
        </div>
      </div>
    </section>
  );
}
