import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { anchorOf } from '../scrollToSection';

/**
 * A page that is still being made (only while developing): its title and the parts other pages
 * already link to, with no content yet. A link to one of them („#jak-mierzymy-wydajnosc”) brings
 * it into view.
 */
export function PlannedPage({
  title,
  sections = [],
}: {
  title: string;
  sections?: readonly { id: string; title: string }[];
}) {
  const { hash } = useLocation();
  useEffect(() => {
    const id = anchorOf(hash);
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [hash]);
  return (
    <section className="not-found content-width">
      <p className="eyebrow">W przygotowaniu</p>
      <h1>{title}</h1>
      <p>Treść tej podstrony pojawi się tu wkrótce.</p>
      {sections.map(({ id, title: heading }) => (
        <section key={id} id={id} className="planned-section">
          <h2>{heading}</h2>
          <p>Opis pojawi się tu wkrótce.</p>
        </section>
      ))}
    </section>
  );
}
