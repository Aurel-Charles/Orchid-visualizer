// About: what the page is, who made it, and the link to its code on GitHub.
// Icons: Lucide for the interface, Simple Icons for the GitHub mark (Lucide has no brand logos).
import { Info, ExternalLink } from 'lucide-react';
import { siGithub } from 'simple-icons';
import { Section } from './controls.jsx';

const REPO = 'https://github.com/Aurel-Charles/Orchid-visualizer';

const GithubMark = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d={siGithub.path} />
  </svg>
);

export default function AboutSection() {
  return (
    <Section
      title={
        <span className="about-title">
          <Info size={12} strokeWidth={2} aria-hidden="true" />
          About
        </span>
      }
      fold="about"
    >
      <p className="note">
        Orchid Screen visualizer turns the MIDI of a Telepathic Instruments Orchid (or any MIDI instrument) into a retro
        pixel screen: chord names, clips, motifs and texts. Works in Chrome (Web MIDI).
      </p>
      <p className="note">Made by Aurel.</p>
      <a className="pill about-link" href={REPO} target="_blank" rel="noopener noreferrer">
        <GithubMark />
        <span>Aurel-Charles/Orchid-visualizer</span>
        <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
      </a>
      <p className="note about-small">Fan-made, not affiliated with Telepathic Instruments.</p>
    </Section>
  );
}
