import { homeSections } from './homeSections';
import { sectionScrollTop } from './scrollToSection';

/** The landing-page section a header link asked for, with where to scroll. */
export function landingSection(id: unknown) {
  if (!homeSections.some((section) => section.id === id)) return undefined;
  const section = document.getElementById(String(id));
  if (!section) return undefined;
  // The films are one window, shown whole; a section with a heading starts under the header.
  return { section, target: section, centered: id === homeSections[0]!.id };
}

/** Where the page will stand once it has glided to that section. */
export function landingTop(id: unknown) {
  const landing = landingSection(id);
  return landing && sectionScrollTop(landing.target, landing.centered);
}
