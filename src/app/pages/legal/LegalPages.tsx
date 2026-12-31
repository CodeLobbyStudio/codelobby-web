import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TransitionLink as Link } from '../../../shared/components/TransitionLink';
import { legal } from './legalInfo';
import { LegalLayout, type LegalSection } from './LegalLayout';

/** A fact still to fill in shows up highlighted, so it cannot go public unnoticed. */
function Fact({ children }: { children: string }) {
  return children.startsWith('UZUPEŁNIJ') ? (
    <mark className="legal-missing">{children}</mark>
  ) : (
    <>{children}</>
  );
}

function Mail() {
  return <a href={`mailto:${legal.email}`}>{legal.email}</a>;
}

const privacySections: LegalSection[] = [
  {
    id: 'administrator',
    title: '1. Administrator danych',
    content: (
      <p>
        Administratorem Twoich danych osobowych jest{' '}
        <Fact>{legal.operator}</Fact>, <Fact>{legal.address}</Fact> (dalej
        „my”). W sprawach danych osobowych pisz na <Mail /> albo listownie na
        adres powyżej. Nie wyznaczyliśmy inspektora ochrony danych, bo przepisy
        tego od nas nie wymagają.
      </p>
    ),
  },
  {
    id: 'dane',
    title: '2. Jakie dane przetwarzamy i skąd je mamy',
    content: (
      <>
        <ul>
          <li>
            <strong>Konto:</strong> adres e-mail, hasło, jeśli je ustawisz
            (przechowujemy tylko jego skrót bcrypt, nigdy samo hasło), imię i
            nazwisko, data założenia konta, wersja i data akceptacji Regulaminu.
          </li>
          <li>
            <strong>Logowanie przez Google, Microsoft lub GitHub:</strong>{' '}
            potwierdzony adres e-mail oraz imię i nazwisko, jeśli dostawca je
            udostępnia. Identyfikator konta u niego odczytujemy tylko podczas
            logowania. Z GitHuba odczytujemy wszystkie potwierdzone adresy, żeby
            znaleźć adres uczelni; zapisujemy tylko główny i uczelniany. Nie
            dostajemy Twojego hasła ani dostępu do skrzynki czy plików.
          </li>
          <li>
            <strong>Uczelnia i numer indeksu:</strong> odczytujemy je z
            potwierdzonego adresu uczelni (np. 123456@student.pwr.edu.pl to
            Politechnika Wrocławska i numer 123456) i zapisujemy razem z nim.
            Nie da się ich wpisać ręcznie.
          </li>
          <li>
            <strong>Lobby i zadania:</strong> zadania, które tworzysz, kod,
            który piszesz w Lobby (zapisuje się na bieżąco), to, które zadania
            otwierasz i kiedy je oddajesz, wyniki testów, czasy wykonania, oceny
            i miejsca w rankingu.
          </li>
          <li>
            <strong>Dane techniczne:</strong> adres IP i czas żądań (ochrona
            przed nadużyciami, np. limity prób logowania), daty i ważność sesji
            logowania z nazwą przeglądarki i systemu, np. „Chrome, Windows”
            (widzisz je w profilu na liście urządzeń), dzienniki serwera (mogą
            zawierać adres e-mail).
          </li>
          <li>
            <strong>Korespondencja:</strong> adres, z którego do nas piszesz,
            treść wiadomości i dane, które w niej podasz.
          </li>
        </ul>
        <p>
          Większość danych podajesz samodzielnie. Przy logowaniu przez
          zewnętrznego dostawcę dane konta otrzymujemy od Google, Microsoft lub
          GitHub: adres e-mail, imię i nazwisko oraz stały identyfikator Twojego
          konta u nich, po którym rozpoznajemy Cię następnym razem. Uczelnię i
          numer indeksu wyprowadzamy z potwierdzonego adresu e-mail.
        </p>
      </>
    ),
  },
  {
    id: 'cele',
    title: '3. Cele i podstawy przetwarzania',
    content: (
      <>
        <ul>
          <li>
            Prowadzenie Konta i Lobby, uruchamianie i ocenianie kodu, ranking
            szybkości oraz wiadomości potrzebne do działania Konta
            (potwierdzenie adresu, nowe hasło): wykonanie umowy, czyli
            Regulaminu (art. 6 ust. 1 lit. b RODO).
          </li>
          <li>
            Bezpieczeństwo Serwisu, limity prób i wykrywanie nadużyć: nasz
            prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO).
          </li>
          <li>
            Odpowiedzi na wiadomości, reklamacje i zgłoszenia treści niezgodnych
            z prawem: wykonanie umowy oraz obowiązki wynikające z przepisów
            (art. 6 ust. 1 lit. b i c RODO), a w pozostałych sprawach nasz
            prawnie uzasadniony interes w odpowiedzi (art. 6 ust. 1 lit. f
            RODO).
          </li>
          <li>
            Ustalenie, dochodzenie lub obrona roszczeń: nasz prawnie uzasadniony
            interes (art. 6 ust. 1 lit. f RODO).
          </li>
        </ul>
        <p>
          Nie wysyłamy reklam ani newslettera, nie profilujemy w celach
          marketingowych i nie sprzedajemy danych.
        </p>
      </>
    ),
  },
  {
    id: 'ocenianie',
    title: '4. Automatyczne ocenianie',
    content: (
      <p>
        Wyniki testów, oceny i ranking szybkości Serwis liczy automatycznie. Nie
        są to decyzje wywołujące wobec Ciebie skutki prawne w rozumieniu art. 22
        RODO: mają charakter pomocniczy, a ostateczną ocenę wystawia Prowadzący.
      </p>
    ),
  },
  {
    id: 'odbiorcy',
    title: '5. Kto widzi Twoje dane',
    content: (
      <ul>
        <li>
          <strong>Prowadzący Lobby</strong>, do którego dołączysz, widzi Twoje
          imię i nazwisko, początek adresu e-mail (przed @), numer indeksu, to,
          które zadania otwierasz i oddajesz, oraz Twoje rozwiązania, wyniki i
          oceny w tym Lobby. Po końcu sesji widzi też ostatnią zapisaną wersję
          kodu z zadań, których nie oddasz. Jeśli używa tych danych poza
          Serwisem (np. do ocen na zajęciach), robi to jako odrębny
          administrator.
        </li>
        <li>
          <strong>Inni Uczestnicy</strong> Lobby nie widzą Twojego imienia ani
          kodu: w rankingu jesteś dla nich numerowanym uczestnikiem.
        </li>
        <li>
          <strong>Podmioty przetwarzające dane na nasze zlecenie:</strong>{' '}
          <Fact>{legal.hosting}</Fact> (serwer i baza danych) oraz {legal.mail}{' '}
          (wysyłka wiadomości e-mail z kodami i linkami).
        </li>
        <li>
          <strong>Google</strong> dostarcza skrzynki pocztowe (Gmail), w których
          prowadzimy korespondencję.
        </li>
        <li>
          <strong>Google, Microsoft i GitHub</strong> dowiadują się, że logujesz
          się do CodeLobby, tylko gdy wybierzesz logowanie przez nich. Działają
          wtedy jako odrębni administratorzy, według własnych zasad prywatności.
        </li>
        <li>
          <strong>Organy publiczne</strong>, gdy obowiązek przekazania danych
          wynika z przepisów.
        </li>
      </ul>
    ),
  },
  {
    id: 'poza-eog',
    title: '6. Przekazywanie poza Europejski Obszar Gospodarczy',
    content: (
      <p>
        Część dostawców (Resend, Google, Microsoft, GitHub) ma siedzibę w USA;
        Resend przechowuje tam dane wysyłanych wiadomości. Podstawą przekazania
        jest decyzja wykonawcza Komisji (UE) 2023/1795 w sprawie ram ochrony
        danych UE–USA (EU-US Data Privacy Framework), a uzupełniająco
        standardowe klauzule umowne zatwierdzone przez Komisję. Kopię tych
        zabezpieczeń otrzymasz, pisząc na <Mail />.
      </p>
    ),
  },
  {
    id: 'okres',
    title: '7. Jak długo przechowujemy dane',
    content: (
      <ul>
        <li>Dane Konta, Lobby i rozwiązań: do usunięcia Konta.</li>
        <li>
          Po usunięciu Konta od razu usuwamy z bazy adres e-mail, imię i
          nazwisko, uczelnię, numer indeksu, hasło, identyfikatory kont Google,
          Microsoft i GitHub, sesje i szkice kodu. Adres e-mail może jeszcze
          zostać w dziennikach serwera i do 30 dni u dostawcy poczty (Resend).
          Twoje rozwiązania i wyniki w Lobby zostają bez danych, które pozwalają
          Cię rozpoznać (Prowadzący widzi „Usunięte konto”), bo są częścią
          wyników całej grupy.
        </li>
        <li>
          Lobby, które prowadzisz, zostają po usunięciu Konta dla ich
          Uczestników, ale wyników, których wcześniej nie udostępnisz, już nie
          zobaczą. Zapisane zadania zostają bez Twoich danych.
        </li>
        <li>
          Kod, który uruchamiasz lub oddajesz (także ten oddany automatycznie po
          końcu sesji), zapisuje się też w osobnym środowisku testowym, pod
          losowym numerem i bez danych Konta. Dlatego te kopie nie znikają razem
          z Kontem.
        </li>
        <li>
          Konto z niepotwierdzonym adresem e-mail: do czasu, aż poprosisz o jego
          usunięcie. Jeśli ktoś podał Twój adres przez pomyłkę, napisz na{' '}
          <Mail />.
        </li>
        <li>
          Sesje logowania: wygasają po 30 dniach bez użycia, najpóźniej po 90
          dniach; zakończone usuwamy po tygodniu.
        </li>
        <li>
          Kody z wiadomości e-mail działają 10 minut, a linki 24 godziny (nowe
          hasło: godzinę); usuwamy je tydzień po wygaśnięciu.
        </li>
        <li>
          Adres IP w limitach prób: do 3 dni. Dzienniki serwera: tylko tak
          długo, jak to potrzebne do wykrywania nadużyć i usuwania awarii.
        </li>
        <li>
          Korespondencja, reklamacje i zgłoszenia: przez czas ich obsługi, a
          potem do upływu terminów przedawnienia roszczeń, które mogą się z nimi
          wiązać.
        </li>
      </ul>
    ),
  },
  {
    id: 'prawa',
    title: '8. Twoje prawa',
    content: (
      <>
        <p>
          Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia,
          ograniczenia przetwarzania i przeniesienia. Większość z nich
          zrealizujesz samodzielnie w{' '}
          <Link to="/profile" plain>
            profilu
          </Link>
          :
        </p>
        <ul>
          <li>
            <strong>Sprostowanie:</strong> zmienisz imię i nazwisko oraz adres
            e-mail (nowy adres działa po kliknięciu linku wysłanego na niego).
          </li>
          <li>
            <strong>Dostęp i przeniesienie:</strong> „Pobierz dane” daje plik
            JSON z Twoim kontem, sesjami logowania, listą Lobby, kodem rozwiązań
            i szkiców oraz tytułami i opisami zadań. Oceny, miejsca w rankingu i
            pliki zadań wyślemy na Twoją prośbę.
          </li>
          <li>
            <strong>Usunięcie:</strong> „Usuń konto” od razu usuwa Twoje dane
            (punkt 7).
          </li>
        </ul>
        <p className="legal-callout">
          <strong>Prawo sprzeciwu.</strong> W każdej chwili możesz wnieść
          sprzeciw wobec przetwarzania Twoich danych na podstawie naszego
          prawnie uzasadnionego interesu (art. 21 RODO), z przyczyn związanych z
          Twoją szczególną sytuacją. Przestaniemy je wtedy w tym celu
          przetwarzać, chyba że wykażemy ważne, prawnie uzasadnione podstawy
          albo dane będą potrzebne do ustalenia, dochodzenia lub obrony
          roszczeń.
        </p>
        <p>
          W pozostałych sprawach napisz na <Mail />. Odpowiemy w ciągu miesiąca
          (w złożonych sprawach termin może się wydłużyć o dwa kolejne, o czym
          Cię uprzedzimy). Masz też prawo wnieść skargę do Prezesa Urzędu
          Ochrony Danych Osobowych (ul. Stanisława Moniuszki 1A, 00-014
          Warszawa).
        </p>
        <p>
          Podanie danych jest dobrowolne, ale bez adresu e-mail nie da się
          założyć Konta.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: '9. Pliki cookies i pamięć przeglądarki',
    content: (
      <>
        <p>
          Używamy wyłącznie plików i pamięci niezbędnych do świadczenia usługi,
          o którą prosisz, dlatego nie pytamy o zgodę (art. 399 ust. 3 pkt 2
          ustawy – Prawo komunikacji elektronicznej). Nie ma analityki, reklam
          ani śledzenia.
        </p>
        <ul>
          <li>
            <code>codelobby_session</code>: utrzymuje zalogowanie na tym
            urządzeniu (do 30 dni od ostatniego użycia), niedostępny dla
            skryptów na stronie.
          </li>
          <li>
            <code>codelobby_sign_in_state</code>: zabezpiecza logowanie przez
            Google, Microsoft lub GitHub, działa 10 minut.
          </li>
          <li>
            Pamięć przeglądarki (localStorage, sessionStorage): znacznik
            zalogowania, ustawienia wyglądu edytora, liczba miejsc, czas i
            rodzaj zadania z ostatnio utworzonego lobby, a do zamknięcia karty
            także niezapisane szkice kodu i niedokończone lobby lub zadanie.
          </li>
        </ul>
        <p>
          Możesz je usunąć w ustawieniach przeglądarki; nastąpi wtedy
          wylogowanie.
        </p>
      </>
    ),
  },
  {
    id: 'bezpieczenstwo',
    title: '10. Bezpieczeństwo',
    content: (
      <p>
        Połączenie jest szyfrowane (HTTPS), hasła przechowujemy jako skróty
        bcrypt, a kod uruchamiamy w odizolowanym środowisku z limitami. Gdy
        wylogujesz się ze wszystkich urządzeń albo zmienisz hasło, kończymy
        wszystkie sesje (na innych urządzeniach może to potrwać do 15 minut). Po
        zmianie hasła urządzenie, na którym ją robisz, zostaje zalogowane.
      </p>
    ),
  },
  {
    id: 'zmiany',
    title: '11. Zmiany polityki',
    content: (
      <p>
        O zmianach tej polityki poinformujemy w Serwisie, a o istotnych także
        e-mailem. Aktualna wersja jest zawsze pod adresem {legal.site}
        /polityka-prywatnosci. Zobacz też <Link to="/regulamin">Regulamin</Link>
        .
      </p>
    ),
  },
];

const termsSections: LegalSection[] = [
  {
    id: 'postanowienia-ogolne',
    title: '1. Postanowienia ogólne',
    content: (
      <ol>
        <li>
          Regulamin określa zasady korzystania z serwisu CodeLobby ({legal.site}
          , dalej „Serwis”). Jest regulaminem, o którym mowa w art. 8 ustawy z
          dnia 18 lipca 2002 r. o świadczeniu usług drogą elektroniczną.
        </li>
        <li>
          Serwis prowadzi <Fact>{legal.operator}</Fact>,{' '}
          <Fact>{legal.address}</Fact>, e-mail: <Mail /> (dalej „Usługodawca”).
        </li>
        <li>Korzystanie z Serwisu jest bezpłatne.</li>
        <li>
          Pojęcia: <strong>Konto</strong> to konto użytkownika w Serwisie;{' '}
          <strong>Lobby</strong> to sesja z zadaniami;{' '}
          <strong>Prowadzący</strong> tworzy Lobby i zadania;{' '}
          <strong>Uczestnik</strong> dołącza do Lobby kodem i rozwiązuje
          zadania; <strong>Treści</strong> to kod, zadania i inne materiały
          dodane przez użytkowników.
        </li>
      </ol>
    ),
  },
  {
    id: 'uslugi',
    title: '2. Rodzaj i zakres usług',
    content: (
      <>
        <p>Usługodawca świadczy drogą elektroniczną usługi:</p>
        <ul>
          <li>prowadzenia Konta;</li>
          <li>
            tworzenia Lobby i zadań w Javie oraz zapraszania Uczestników kodem
            lub linkiem;
          </li>
          <li>
            edytora kodu w przeglądarce oraz uruchamiania kodu i testów w
            odizolowanym środowisku;
          </li>
          <li>
            automatycznego oceniania rozwiązań i rankingu szybkości wykonania;
          </li>
          <li>udostępniania stron Serwisu, także bez Konta.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'wymagania-techniczne',
    title: '3. Wymagania techniczne i zagrożenia',
    content: (
      <ol>
        <li>
          Potrzebne są: urządzenie z dostępem do Internetu, aktualna
          przeglądarka (Chrome, Edge, Firefox lub Safari) z włączonym
          JavaScriptem i plikami cookies oraz adres e-mail.
        </li>
        <li>
          Korzystanie z Internetu wiąże się z zagrożeniami, takimi jak złośliwe
          oprogramowanie, wyłudzanie danych (phishing) czy przejęcie konta. Nie
          prosimy o hasło w wiadomościach; loguj się tylko na {legal.site} i
          używaj silnego, unikalnego hasła.
        </li>
      </ol>
    ),
  },
  {
    id: 'umowa',
    title: '4. Zawarcie i rozwiązanie umowy',
    content: (
      <ol>
        <li>
          Umowa o prowadzenie Konta zostaje zawarta na czas nieokreślony z
          chwilą założenia Konta: adresem e-mail, z hasłem lub bez (Konto działa
          po wpisaniu kodu wysłanego na ten adres), albo przez Google, Microsoft
          lub GitHub. Zakładając Konto, akceptujesz Regulamin; jego wersję i
          datę akceptacji zapisujemy przy Koncie.
        </li>
        <li>Z Serwisu mogą korzystać osoby, które ukończyły 16 lat.</li>
        <li>
          Możesz rozwiązać umowę w każdej chwili, bez podania przyczyny,
          usuwając Konto: Profil →{' '}
          <Link to="/profile/privacy" plain>
            Dane i prywatność
          </Link>{' '}
          → Usuń konto. Umowa wygasa z chwilą usunięcia Konta. Co dzieje się
          wtedy z danymi, opisuje{' '}
          <Link to="/polityka-prywatnosci">Polityka prywatności</Link>.
        </li>
        <li>
          Usługodawca może rozwiązać umowę z zachowaniem 30-dniowego
          wypowiedzenia z ważnej przyczyny, np. zakończenia działania Serwisu
          albo zmiany przepisów uniemożliwiającej świadczenie usług, a bez
          wypowiedzenia przy poważnym lub uporczywym naruszeniu Regulaminu.
          Oświadczenie wraz z uzasadnieniem wysyła na adres e-mail Konta.
        </li>
        <li>
          Usługi niewymagające Konta kończą się z chwilą opuszczenia Serwisu.
        </li>
      </ol>
    ),
  },
  {
    id: 'konto',
    title: '5. Konto',
    content: (
      <ol>
        <li>
          Podajesz prawdziwe dane i nie udostępniasz Konta innym osobom.
          Uczelnię i numer indeksu Serwis odczytuje z potwierdzonego adresu
          uczelni; nie można ich wpisać ręcznie.
        </li>
        <li>
          W{' '}
          <Link to="/profile" plain>
            profilu
          </Link>{' '}
          samodzielnie zmieniasz imię i nazwisko, adres e-mail (nowy adres
          działa po kliknięciu linku wysłanego na niego) i hasło, pobierasz
          kopię swoich danych oraz wylogowujesz się ze wszystkich urządzeń.
        </li>
      </ol>
    ),
  },
  {
    id: 'zasady',
    title: '6. Zasady korzystania',
    content: (
      <ol>
        <li>Zabronione jest dostarczanie treści o charakterze bezprawnym.</li>
        <li>
          Zabronione są w szczególności: próby wyjścia poza środowisko
          uruchomieniowe, atakowanie Serwisu lub innych systemów, celowe
          przeciążanie serwerów, uruchamianie złośliwego kodu, obchodzenie
          limitów, podszywanie się pod inne osoby oraz naruszanie cudzych praw,
          w tym autorskich.
        </li>
        <li>
          Kod jest uruchamiany w odizolowanym środowisku z limitami czasu,
          pamięci i liczby uruchomień.
        </li>
        <li>
          Zasady samodzielności pracy w Lobby (np. zakaz korzystania z cudzych
          rozwiązań) ustala i egzekwuje Prowadzący.
        </li>
      </ol>
    ),
  },
  {
    id: 'tresci',
    title: '7. Treści użytkowników',
    content: (
      <ol>
        <li>
          Prawa do kodu i zadań zostają przy ich autorach. Udzielasz Usługodawcy
          niewyłącznej, nieodpłatnej licencji na przechowywanie, uruchamianie i
          wyświetlanie Twoich Treści w zakresie i przez czas potrzebny do
          działania Serwisu (np. Prowadzący widzi rozwiązania Uczestników
          swojego Lobby).
        </li>
        <li>
          Serwis nie publikuje Treści publicznie: rozwiązanie widzi Prowadzący
          Lobby, a jego autor znajdzie je w pliku „Pobierz dane” w profilu.
        </li>
        <li>
          Prowadzący odpowiada za to, że ma prawo używać zadań, które dodaje.
        </li>
      </ol>
    ),
  },
  {
    id: 'zgloszenia',
    title: '8. Zgłaszanie treści i moderacja',
    content: (
      <ol>
        <li>
          Treść, którą uważasz za niezgodną z prawem lub Regulaminem, zgłoś na{' '}
          <Mail />. Zgłoszenie powinno zawierać: wyjaśnienie, dlaczego treść
          jest niezgodna z prawem; jej dokładne wskazanie (np. kod Lobby, nazwę
          zadania lub adres strony); imię i nazwisko oraz adres e-mail
          zgłaszającego (z wyjątkiem zgłoszeń niektórych przestępstw przeciwko
          dzieciom); oświadczenie, że zgłaszający w dobrej wierze uważa
          informacje w zgłoszeniu za prawdziwe i kompletne.
        </li>
        <li>
          Potwierdzamy otrzymanie zgłoszenia, rozpatrujemy je bez zbędnej zwłoki
          i informujemy zgłaszającego o decyzji oraz możliwości odwołania.
        </li>
        <li>
          Treści moderujemy ręcznie: po zgłoszeniu albo z własnej inicjatywy,
          gdy zauważymy naruszenie. Nie stosujemy algorytmicznej moderacji.
          Techniczne limity (np. czasu wykonania kodu czy liczby żądań z jednego
          adresu IP) służą bezpieczeństwu i nie oceniają treści.
        </li>
        <li>
          W razie naruszenia Usługodawca może, proporcjonalnie do jego wagi,
          usunąć lub zablokować Treść, zablokować Lobby albo zawiesić lub usunąć
          Konto. O decyzji informuje na adres e-mail Konta, podając jej zakres,
          uzasadnienie, podstawę i sposób odwołania.
        </li>
        <li>
          Od decyzji możesz się odwołać w ciągu 6 miesięcy, pisząc na <Mail />;
          odwołanie rozpatrzymy w ciągu 14 dni. Możesz też złożyć skargę do
          Prezesa Urzędu Komunikacji Elektronicznej jako koordynatora do spraw
          usług cyfrowych albo dochodzić swoich praw przed sądem.
        </li>
        <li>
          O informacjach wskazujących na przestępstwo zagrażające życiu lub
          bezpieczeństwu osób Usługodawca niezwłocznie zawiadamia policję lub
          prokuraturę.
        </li>
      </ol>
    ),
  },
  {
    id: 'oceny-i-ranking',
    title: '9. Oceny i ranking',
    content: (
      <ol>
        <li>
          Kod, który piszesz w Lobby, zapisuje się na bieżąco. Gdy sesja się
          skończy, Serwis sam oddaje do oceny ostatnią zapisaną wersję z każdego
          otwartego zadania, którego nie oddasz; widzi ją Prowadzący.
        </li>
        <li>
          Wyniki testów, oceny i ranking szybkości są liczone automatycznie i
          mają charakter pomocniczy. Pomiary czasu mogą się nieznacznie różnić
          między uruchomieniami. Ostateczną ocenę wystawia Prowadzący.
        </li>
      </ol>
    ),
  },
  {
    id: 'odpowiedzialnosc',
    title: '10. Dostępność i odpowiedzialność',
    content: (
      <ol>
        <li>
          Dokładamy starań, żeby Serwis działał bez przerw, ale bywają prace
          techniczne i awarie. Serwis jest bezpłatny i udostępniany w obecnej
          postaci. Zalecamy przechowywać kopie własnego kodu i zadań.
        </li>
        <li>
          Usługodawca nie odpowiada za Treści użytkowników, o których bezprawnym
          charakterze nie wie (art. 6 aktu o usługach cyfrowych), ani za przerwy
          wynikające z przyczyn od niego niezależnych. Nie wyłącza to
          odpowiedzialności, której nie można wyłączyć na podstawie przepisów, w
          szczególności za szkodę wyrządzoną umyślnie.
        </li>
      </ol>
    ),
  },
  {
    id: 'reklamacje',
    title: '11. Reklamacje',
    content: (
      <p>
        Reklamacje dotyczące działania Serwisu wysyłaj na <Mail />. Opisz
        problem, podaj adres e-mail Konta i, jeśli możesz, kiedy problem
        wystąpił. Odpowiemy w ciągu 14 dni od otrzymania reklamacji, na adres, z
        którego ją wysłano.
      </p>
    ),
  },
  {
    id: 'kontakt',
    title: '12. Kontakt i punkt kontaktowy',
    content: (
      <p>
        Punktem kontaktowym dla użytkowników oraz organów państw członkowskich,
        Komisji Europejskiej i Europejskiej Rady ds. Usług Cyfrowych (art. 11 i
        12 rozporządzenia (UE) 2022/2065 – aktu o usługach cyfrowych) jest adres{' '}
        <Mail />. Porozumiewamy się po polsku i angielsku, a wiadomości czyta i
        rozpatruje człowiek. W sprawach współpracy pisz na {legal.businessEmail}
        . Wszystkie adresy znajdziesz na stronie{' '}
        <Link to="/kontakt">Kontakt</Link>.
      </p>
    ),
  },
  {
    id: 'dane-osobowe',
    title: '13. Dane osobowe',
    content: (
      <p>
        Zasady przetwarzania danych opisuje{' '}
        <Link to="/polityka-prywatnosci">Polityka prywatności</Link>.
      </p>
    ),
  },
  {
    id: 'zmiany-regulaminu',
    title: '14. Zmiany Regulaminu i postanowienia końcowe',
    content: (
      <ol>
        <li>
          Regulamin jest dostępny bezpłatnie pod adresem {legal.site}/regulamin,
          w formie, którą można zapisać i wydrukować (np. funkcją przeglądarki).
        </li>
        <li>
          Regulamin może się zmienić z ważnej przyczyny, np. zmiany przepisów,
          zakresu usług lub wymagań bezpieczeństwa. O zmianach informujemy w
          Serwisie i e-mailem co najmniej 14 dni przed ich wejściem w życie.
          Jeśli się nie zgadzasz, możesz wcześniej usunąć Konto.
        </li>
        <li>
          Do umowy stosuje się prawo polskie. Nie pozbawia to konsumenta
          ochrony, jaką dają mu bezwzględnie obowiązujące przepisy państwa jego
          zwykłego pobytu.
        </li>
      </ol>
    ),
  },
];

/** Both documents, by what each shows. */
const documentPages = {
  privacy: {
    path: '/polityka-prywatnosci',
    title: 'Polityka prywatności',
    lead: 'Jakie dane zbiera CodeLobby, po co, komu je przekazuje i jakie masz prawa.',
    sections: privacySections,
  },
  terms: {
    path: '/regulamin',
    title: 'Regulamin',
    lead: 'Zasady korzystania z CodeLobby: wspólnych sesji programowania w Javie z oceną i rankingiem szybkości.',
    sections: termsSections,
  },
} as const;

/**
 * Regulamin or Polityka prywatności. One component for both routes, so that moving between them
 * React keeps the page (and its switch) and changes only what differs.
 */
export function LegalDocumentPage({
  document,
}: {
  document: 'terms' | 'privacy';
}) {
  const page = documentPages[document];
  const { key, state } = useLocation();
  // Picked in the switch, the page stays and only its panel changes (LegalLayout). Opened by any
  // other link (the footer's, one in the text): anew, from the top, with the page's entrance.
  const [entry, setEntry] = useState({ document, key });
  if (entry.document !== document)
    setEntry({
      document,
      key: state?.fromSwitch === true ? entry.key : key,
    });
  return (
    <LegalLayout
      key={entry.key}
      pages={[documentPages.terms, documentPages.privacy]}
      meta={<>Obowiązuje od {legal.effective} r.</>}
      sections={page.sections}
    />
  );
}
