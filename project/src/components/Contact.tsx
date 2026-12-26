import React, { useState } from 'react';
import { Mail, MapPin, MessageCircle, Github, Linkedin } from 'lucide-react';
import { PortfolioData, socialUrl } from '../lib/api';
import { Reveal } from './fx/Reveal';
import { Magnetic } from './fx/Magnetic';
import { SectionHeading } from './fx/SectionHeading';

const Contact: React.FC<{ data: PortfolioData }> = ({ data }) => {
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const whatsappUrl = socialUrl(data.socials, 'WhatsApp');
  const whatsappNumber = whatsappUrl.match(/(\d{6,})/)?.[1] || '';
  const githubUrl = socialUrl(data.socials, 'GitHub');
  const linkedinUrl = socialUrl(data.socials, 'LinkedIn');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whatsappNumber) return;
    setIsSubmitting(true);

    const subjectMap: Record<string, string> = {
      freelance: 'Freelance Project',
      collaboration: 'Collaboration',
      'job-opportunity': 'Job Opportunity',
      consultation: 'Technical Consultation',
      other: 'General Inquiry',
    };
    const subjectText = subjectMap[formData.subject] || 'Inquiry';

    const text = `Hello ${data.name}!

I'm *${formData.name.trim()}*
Email: ${formData.email.trim()}

*Subject:* ${subjectText}

${formData.message.trim()}

Looking forward to hearing from you!
Thank you`;

    window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');

    setTimeout(() => {
      setFormData({ name: '', email: '', subject: '', message: '' });
      setIsSubmitting(false);
    }, 1000);
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const contactInfo = [
    data.email && {
      icon: Mail,
      title: 'Email',
      value: data.email,
      link: `mailto:${data.email}`,
    },
    data.location && {
      icon: MapPin,
      title: 'Location',
      value: data.location,
      link: `https://maps.google.com?q=${encodeURIComponent(data.location)}`,
      external: true,
    },
  ].filter(Boolean) as { icon: typeof Mail; title: string; value: string; link: string; external?: boolean }[];

  const socialLinks = [
    githubUrl && { icon: Github, name: 'GitHub', url: githubUrl },
    linkedinUrl && { icon: Linkedin, name: 'LinkedIn', url: linkedinUrl },
    whatsappUrl && { icon: MessageCircle, name: 'WhatsApp', url: whatsappUrl },
  ].filter(Boolean) as { icon: typeof Github; name: string; url: string }[];

  // Boxed fields on the inverted card — invert-ink/5 reads as a light-gray
  // fill on the (white in dark mode / black in light mode) card surface,
  // whichever way the card itself flips.
  const inputClass =
    'w-full bg-invert-ink/5 border border-invert-ink/10 focus:border-invert-ink/40 rounded-sm px-4 py-3 text-invert-ink placeholder-invert-ink/40 focus:outline-none transition-colors duration-300';

  return (
    <section id="contact" className="py-28 md:py-36 relative overflow-hidden">
      {/* Giant watermark word spanning the whole section — same device as the
          numerals in Projects. The card sits at less than full opacity (not
          fully solid) specifically so this stays visible bleeding through it;
          at any one viewport width the card can end up wider than the word,
          so peeking around the edges alone isn't reliable. */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0">
        <span className="font-display text-[26vw] leading-none text-line/30 whitespace-nowrap">
          CONTACT
        </span>
      </div>

      <div className="container mx-auto px-6 md:px-10 relative z-10">
        <SectionHeading index={data.recap ? "07" : "06"} kicker="Get In Touch" title="Contact" />

        <Reveal y={30} className="relative max-w-5xl mx-auto">
          <div className="relative bg-invert-bg/75 backdrop-blur-xl border border-invert-ink/10 shadow-2xl shadow-black/20 text-invert-ink p-8 sm:p-10 md:p-14">
            {/* Soft sheen for depth — the hallmark of a glass panel over a busy backdrop. */}
            <div className="absolute inset-0 bg-gradient-to-br from-invert-ink/[0.06] via-transparent to-transparent pointer-events-none" />
            <div className="relative z-10 grid lg:grid-cols-2 gap-12">
              <div>
                <h3 className="font-display text-4xl sm:text-5xl tracking-wide mb-3">Let's talk</h3>
                <p className="text-invert-ink/60 mb-10 max-w-sm">
                  Ready to work together, or just have a question? I'm currently available for
                  freelance projects and full-time opportunities.
                </p>

                <div className="divide-y divide-invert-ink/10 mb-10">
                  {contactInfo.map((contact) => {
                    const Icon = contact.icon;
                    return (
                      <a
                        key={contact.title}
                        href={contact.link}
                        target={contact.external ? '_blank' : undefined}
                        rel={contact.external ? 'noopener noreferrer' : undefined}
                        className="group flex items-center gap-4 py-4 first:pt-0"
                      >
                        <Icon size={18} className="flex-shrink-0 opacity-60" />
                        <div>
                          <p className="text-[11px] uppercase tracking-widest text-invert-ink/50">
                            {contact.title}
                          </p>
                          <p className="font-medium group-hover:opacity-70 transition-opacity">
                            {contact.value}
                          </p>
                        </div>
                      </a>
                    );
                  })}
                </div>

                {socialLinks.length > 0 && (
                  <div className="flex gap-3 mb-10">
                    {socialLinks.map((social) => {
                      const Icon = social.icon;
                      return (
                        <Magnetic key={social.name}>
                          <a
                            href={social.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={social.name}
                            className="block p-3 border border-invert-ink/15 hover:border-invert-ink/40 transition-colors"
                          >
                            <Icon size={18} />
                          </a>
                        </Magnetic>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  <span className="font-semibold uppercase text-xs tracking-wide">
                    Available for new projects
                  </span>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="name" className="block text-[11px] uppercase tracking-widest text-invert-ink/50 mb-2">
                      First Name
                    </label>
                    <input
                      type="text"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      required
                      className={inputClass}
                      placeholder="John"
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-[11px] uppercase tracking-widest text-invert-ink/50 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      className={inputClass}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="subject" className="block text-[11px] uppercase tracking-widest text-invert-ink/50 mb-2">
                    Subject
                  </label>
                  <select
                    id="subject"
                    name="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    required
                    className={`${inputClass} appearance-none`}
                  >
                    {[
                      ['', 'Select a subject'],
                      ['freelance', 'Freelance Project'],
                      ['collaboration', 'Collaboration'],
                      ['job-opportunity', 'Job Opportunity'],
                      ['consultation', 'Technical Consultation'],
                      ['other', 'Other'],
                    ].map(([value, label]) => (
                      <option
                        key={value}
                        value={value}
                        style={{ backgroundColor: 'rgb(var(--invert-bg))', color: 'rgb(var(--invert-ink))' }}
                      >
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="message" className="block text-[11px] uppercase tracking-widest text-invert-ink/50 mb-2">
                    Message
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    rows={4}
                    value={formData.message}
                    onChange={handleChange}
                    required
                    className={`${inputClass} resize-none`}
                    placeholder="Type your message just here..."
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || !whatsappNumber}
                  className="inline-flex items-center gap-2 bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white px-6 py-3.5 rounded-sm font-bold uppercase tracking-wide text-sm transition-colors duration-300"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Opening WhatsApp...</span>
                    </>
                  ) : (
                    <>
                      <span>Submit</span>
                      <MessageCircle size={16} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
};

export default Contact;
