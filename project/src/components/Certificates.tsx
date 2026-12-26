import React from 'react';
import { Award } from 'lucide-react';
import c1 from '../images/certificates/js.png';
import c2 from '../images/certificates/advanced.png';
import c3 from '../images/certificates/html.png';
import c4 from '../images/certificates/react.png';
import c5 from '../images/certificates/node.png';
import c6 from '../images/certificates/db.png';
import c7 from '../images/certificates/mern.png';
import { PortfolioData } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { SectionHeading } from './fx/SectionHeading';
import { ImageReveal } from './fx/ImageReveal';

// Certificate screenshots are bundled build-time assets — the underlying
// achievement (title, order, date) comes from the API; this just matches a
// locally-shipped image to it by title, with a graceful icon fallback for
// any achievement added later that has no matching image on hand.
const CERT_IMAGES: Record<string, string> = {
  javascript: c1,
  'advanced javascript': c2,
  'html & css': c3,
  react: c4,
  'node.js': c5,
  databases: c6,
  'mern stack': c7,
};

const Certificates: React.FC<{ data: PortfolioData }> = ({ data }) => {
  if (!data.achievements.length) return null;

  return (
    <section className="relative py-28 md:py-36">
      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading
          index="03"
          kicker="Credentials"
          title="Certifications"
          description="MERN stack learning & achievements."
        />

        <Reveal
          stagger={0.1}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {data.achievements.map((cert, i) => {
            const img = CERT_IMAGES[cert.title.trim().toLowerCase()];
            return (
              <div
                key={cert.id}
                className="group relative border border-line/10 hover:border-ferrari-600/50 transition-colors duration-300"
              >
                <span className="absolute top-3 left-3 z-10 font-display text-ferrari-500/70 text-xl">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <ImageReveal className="w-full h-56 bg-panel/[0.03]" delay={i * 0.05}>
                  {img ? (
                    <img src={img} alt={cert.title} className="w-full h-full object-contain p-6" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Award size={48} className="text-ferrari-500/60" />
                    </div>
                  )}
                </ImageReveal>
                <div className="px-4 py-4 border-t border-line/10">
                  <p className="text-ink-soft font-medium">{cert.title}</p>
                  {cert.issuer && <p className="text-muted text-xs mt-1">{cert.issuer}</p>}
                </div>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
};

export default Certificates;
