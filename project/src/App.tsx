import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { ThemeProvider } from './context/ThemeContext';
import { AuroraBackground } from './components/fx/AuroraBackground';
import { SocialRail } from './components/fx/SocialRail';
import { BackToTop } from './components/fx/BackToTop';
import { PinnedMorph, parseManifesto } from './components/fx/PinnedMorph';
import pic from './images/img.png';
import Header from './components/Header';
import Hero from './components/Hero';
import About from './components/About';
import Skills from './components/Skills';
import Certificates from './components/Certificates';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Contact from './components/Contact';
import ActivityRecap from './components/ActivityRecap';
import Footer from './components/Footer';

function Loading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 rounded-full border-2 border-line/20 border-t-ferrari-500 animate-spin" />
        <p className="text-muted text-sm tracking-wide">Loading portfolio…</p>
      </div>
    </div>
  );
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="max-w-md text-center bg-panel/5 border border-line/10 rounded-2xl p-8 backdrop-blur-lg">
        <p className="text-lg font-semibold text-ink mb-2">Couldn't load the portfolio</p>
        <p className="text-muted text-sm mb-6">{message}</p>
        <button
          onClick={onRetry}
          className="px-5 py-2.5 rounded-sm bg-ferrari-500 hover:bg-ferrari-600 text-invert-ink font-semibold uppercase tracking-wide transition-all"
        >
          Try again
        </button>
      </div>
    </div>
  );
}

function Content() {
  const { data, loading, error, retry } = usePortfolio();

  if (loading) return <Loading />;
  if (error || !data) return <LoadError message={error || 'No data'} onRetry={retry} />;

  return (
    <>
      <Header data={data} />
      <SocialRail data={data} />
      <main id="main-content">
        <Hero data={data} />
        <PinnedMorph
          image={data.avatarUrl || pic}
          alt={data.name}
          kicker="Philosophy"
          words={parseManifesto(
            "I'm driven by curiosity — by chasing that **one percent of improvement** most engineers overlook. Every bug is a lesson, every project a chance to become **cleaner, faster, more complete.**",
          )}
        />
        <About data={data} />
        <Skills data={data} />
        <Certificates data={data} />
        <Experience data={data} />
        <Projects data={data} />
        <ActivityRecap data={data} />
        <Contact data={data} />
      </main>
      <Footer data={data} />
      <BackToTop />
    </>
  );
}

function App() {
  return (
    <ThemeProvider>
      <PortfolioProvider>
        <div className="bg-page text-ink overflow-x-hidden min-h-screen">
          <AuroraBackground />
          <Content />
        </div>
      </PortfolioProvider>
    </ThemeProvider>
  );
}

export default App;
