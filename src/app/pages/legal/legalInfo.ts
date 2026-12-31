/**
 * Who runs CodeLobby and with whose help: the facts the privacy policy and the terms state.
 * Fill in every value starting with "UZUPEŁNIJ" before going public (the pages highlight them).
 */
export const legal = {
  /** Usługodawca i administrator danych: imię i nazwisko albo nazwa firmy. */
  operator: 'Jędrzej Stefanowski',
  /** Adres do korespondencji (ustawa o świadczeniu usług drogą elektroniczną, art. 5). */
  address: 'ul. Komuny Paryskiej 81/39, 50-452 Wrocław',
  /** Pomoc, sprawy konta, dane osobowe, reklamacje i zgłoszenia treści (punkt kontaktowy). */
  email: 'codelobby.app@gmail.com',
  /** Współpraca i sprawy biznesowe. */
  businessEmail: 'jedreekwork@gmail.com',
  site: 'codelobby.dev',
  /** Gdzie stoi serwer (hosting): nazwa firmy i kraj. Paczka na serwer wpisuje właściwą (codelobby-infra). */
  hosting: import.meta.env.VITE_HOSTING || 'Hetzner Online GmbH (Niemcy)',
  /** Kto wysyła maile z linkami (firma z umowy powierzenia; Resend to jej marka). */
  mail: 'Plus Five Five, Inc., marka Resend (USA)',
  /** Data, od której obowiązują obecne wersje dokumentów. */
  effective: '30 grudnia 2026',
} as const;
