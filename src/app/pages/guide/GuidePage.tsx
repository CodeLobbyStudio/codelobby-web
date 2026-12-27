import { onceNeeded } from '../../../shared/onceNeeded';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TransitionLink as Link } from '../../../shared/components/TransitionLink';
import { DrawnAhead } from '../../../features/lobby/DrawnAhead';
import { solutionLimits } from '../../../features/workspace/runTypes';
import { middleTime, speedPairs } from '../home/speedPairs';
import { legal } from '../legal/legalInfo';
import { LegalLayout, type LegalSection } from '../legal/LegalLayout';
import { guides, proofPath } from './guides';
import { proofSections } from './proof';
import './guide.css';

const teacherSections: LegalSection[] = [
  {
    id: 'na-poczatek',
    title: 'Na początek',
    content: (
      <>
        <p>
          CodeLobby jest do wspólnego pisania kodu na zajęciach: na
          laboratoriach, ćwiczeniach i kolokwiach próbnych, na lekcji
          informatyki, na kole albo na małym konkursie. Wszyscy dostają te same
          zadania w Javie, a rozwiązania sprawdzają testy.
        </p>
        <ul>
          <li>
            <strong>Ile kosztuje:</strong> nic. Korzystanie jest bezpłatne dla
            prowadzących i uczestników.
          </li>
          <li>
            <strong>Co trzeba zainstalować:</strong> nic. Wystarczy aktualna
            przeglądarka i konto: Google, GitHub albo e-mail. Uczestnicy też
            potrzebują konta.
          </li>
          <li>
            <strong>Ile osób:</strong> lobby ma do 20 miejsc razem z Tobą, czyli
            do 19 uczestników. Dla większej grupy utwórz kilka lobby z tym samym
            zapisanym zadaniem.
          </li>
          <li>
            <strong>Ile czasu:</strong> sesja trwa od 5 do 120 minut. W jej
            trakcie możesz dodać czas wszystkim.
          </li>
          <li>
            <strong>Jaka Java:</strong> 21.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'sesja-krok-po-kroku',
    title: 'Sesja krok po kroku',
    content: (
      <ol>
        <li>
          Tworzysz lobby: nazwa, liczba miejsc, czas i zadania. Piszesz nowe
          albo wybierasz do pięciu zapisanych.
        </li>
        <li>Wysyłasz grupie kod zaproszenia albo link.</li>
        <li>
          Uczestnicy dołączają do poczekalni, a Ty zaczynasz sesję. Spóźnieni
          wejdą tym samym kodem także później, ale koniec jest dla wszystkich
          ten sam.
        </li>
        <li>
          Każdy pisze w przeglądarce, sprawdza kod na testach publicznych i
          oddaje rozwiązanie.
        </li>
        <li>
          Po sesji oddane rozwiązania przechodzą wszystkie testy, także ukryte.
          Potem powstaje ranking szybkości.
        </li>
        <li>
          Przeglądasz wyniki i kod, a tabelę z wynikami możesz pobrać do
          arkusza. Uczestnicy zobaczą oceny dopiero wtedy, gdy je udostępnisz.
        </li>
      </ol>
    ),
  },
  {
    id: 'zadania-i-testy',
    title: 'Zadania i testy',
    content: (
      <>
        <p>
          Zadania piszesz samodzielnie: treść, kod startowy, testy i wzorce,
          czyli Twoje rozwiązania, z którymi porównamy czasy. Zapisane zadanie
          możesz wykorzystać w następnym lobby.
        </p>
        <ul>
          <li>
            <strong>Testy publiczne</strong> uczestnik widzi i uruchamia w
            trakcie pisania.
          </li>
          <li>
            <strong>Testy ukryte</strong> uruchamiają się dopiero po oddaniu,
            więc nie da się pisać kodu tylko pod przykłady.
          </li>
          <li>
            <strong>Co da się sprawdzić:</strong> wynik jednej metody albo całą
            klasę, której metody testy wywołują po kolei. Metoda przyjmuje i
            zwraca liczby, znaki, napisy, tablice, listy, zbiory i mapy, a także
            obiekty Twoich klas: listy wiązane, drzewa, grafy. Może też nic nie
            zwracać, tylko zmieniać tablicę albo listę, którą dostała.
          </li>
          <li>
            <strong>Węzły i własne klasy:</strong> klasę, którą mają znać i
            testy, i uczestnik, dodaj jako plik tylko do odczytu.{' '}
            <code>ListNode</code>, <code>TreeNode</code> i <code>Node</code>{' '}
            dodasz jednym kliknięciem. W swoim rozwiązaniu uczestnik może
            tworzyć dowolnie dużo własnych klas.
          </li>
          <li>
            <strong>Ile:</strong> do 200 testów i do 3 wzorców w zadaniu.
          </li>
          <li>
            <strong>Limity:</strong> rozwiązanie ma {solutionLimits.time} czasu
            procesora i {solutionLimits.memory} pamięci na wszystkie testy
            razem. Gdy zadanie ma wzorce i najwolniejszy z nich potrzebuje
            więcej niż sekundę, limit rośnie do czterokrotności jego czasu,
            najwyżej do {solutionLimits.longest}. Dzięki temu poprawne
            rozwiązanie ma zapas także przy dużych testach.
          </li>
          <li>
            <strong>Porównywanie wyników:</strong> liczby całkowite, napisy i
            kolekcje muszą się zgadzać dokładnie. Ułamki <code>double</code>{' '}
            mogą różnić się o jedną milionową swojej wartości, a{' '}
            <code>float</code> o jedną dziesięciotysięczną, bo to samo działanie
            w innej kolejności daje inne ostatnie cyfry. Kwoty licz więc w
            groszach albo jako <code>BigDecimal</code>, które muszą się zgadzać
            co do cyfry. Kolejność elementów listy i tablicy ma znaczenie, chyba
            że w teście wybierzesz <code>anyOrder</code>. Gdy dobrych odpowiedzi
            jest kilka, podaj je wszystkie przez <code>anyOf</code>.
          </li>
          <li>
            <strong>Jak dobrać testy:</strong> niech każdy sprawdza co innego,
            także przypadki skrajne, bo od doboru testów zależy ocena. Dodaj też
            kilka z dużymi danymi. Przy samych małych testach ranking zwykle
            kończy się remisem, bo wtedy liczy się głównie start Javy.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'kto-co-widzi',
    title: 'Kto co widzi',
    content: (
      <ul>
        <li>
          <strong>Ty</strong> widzisz imiona i nazwiska, numery indeksów, kto
          otworzył i oddał zadanie, wyniki testów i kod każdej osoby.
        </li>
        <li>
          <strong>Uczestnik</strong> widzi swój wynik, swój kod z testami
          publicznymi, swoje miejsce i wzorce. Pozostali są dla niego numerami,
          bez nazwisk i bez kodu.
        </li>
      </ul>
    ),
  },
  {
    id: 'ranking-i-ocena',
    title: 'Ranking i ocena',
    content: (
      <>
        <p>
          Ranking szybkości porównuje, czyj kod działa krócej. Nie liczy się w
          nim to, kto oddał pierwszy, więc nikogo nie premiuje za pośpiech.
          Biorą w nim udział tylko rozwiązania, które przeszły testy. Niepewna
          różnica nikomu nie pogarsza miejsca. Sposób pomiaru opisujemy osobno:{' '}
          <Link to="/jak-mierzymy-szybkosc">jak mierzymy szybkość</Link>.
        </p>
        <p>
          Ranking potrzebuje wzorca. Jeśli rywalizacja nie pasuje do Twoich
          zajęć, nie dodawaj go: zostaną same testy. Wyniki są pomocą, a ocenę
          wystawiasz Ty.
        </p>
      </>
    ),
  },
  {
    id: 'szkola-i-konkurs',
    title: 'Szkoła i konkurs',
    content: (
      <>
        <p>
          <strong>W szkole:</strong> z CodeLobby mogą korzystać osoby, które
          ukończyły 16 lat. Sprawdź to przed lekcją, zwłaszcza w pierwszych
          klasach.
        </p>
        <p>
          <strong>Na konkursie:</strong> jedno lobby zmieści do 19 zawodników.
          Jeśli planujesz większy konkurs, napisz do nas, zanim ogłosisz datę:{' '}
          <a href={`mailto:${legal.businessEmail}`}>{legal.businessEmail}</a>.
        </p>
      </>
    ),
  },
  {
    id: 'dane-i-bezpieczenstwo',
    title: 'Dane i bezpieczeństwo',
    content: (
      <>
        <ul>
          <li>
            Administratorem danych kont jest {legal.operator}. Serwer i baza
            danych stoją w {legal.hosting}.
          </li>
          <li>
            Kod uczestników uruchamiamy w odizolowanym środowisku z limitami
            czasu i pamięci. Nie ma w nim Twoich testów ani oczekiwanych
            wyników.
          </li>
          <li>
            Nie wyświetlamy reklam, nie używamy narzędzi śledzących i nie
            sprzedajemy danych.
          </li>
          <li>
            Konto wraz z danymi każdy może usunąć w swoim profilu. Szczegóły są
            w <Link to="/polityka-prywatnosci">Polityce prywatności</Link>.
          </li>
        </ul>
        <p>
          Masz pytania od działu informatycznego albo inspektora danych Twojej
          uczelni czy szkoły? Prześlij je na{' '}
          <a href={`mailto:${legal.email}`}>{legal.email}</a>, odpowiemy na
          każde.
        </p>
      </>
    ),
  },
  {
    id: 'czego-jeszcze-nie-ma',
    title: 'Czego jeszcze nie ma',
    content: (
      <p>
        CodeLobby jest nowe. Na razie działa tylko z Javą, nie łączy się z
        Moodle ani USOS i nie zmieści w jednym lobby całego wykładu. Jeśli
        czegoś z tego potrzebujesz, <Link to="/kontakt">napisz</Link>: tak
        ustalamy, co robić dalej.
      </p>
    ),
  },
];

const milliseconds = onceNeeded(
  () =>
    new Intl.NumberFormat('pl-PL', {
      minimumSignificantDigits: 3,
      maximumSignificantDigits: 3,
    }),
);

/** The rounds of the home page's pairs as they were measured: nothing there is made up. */
function Measured() {
  return speedPairs.map((pair) => (
    <table key={pair.names.left} className="guide-rounds">
      <caption>
        {pair.names.left} i {pair.names.right.toLowerCase()}, czas w ms
      </caption>
      <thead>
        <tr>
          <th scope="col">Runda</th>
          <th scope="col">{pair.names.left}</th>
          <th scope="col">{pair.names.right}</th>
        </tr>
      </thead>
      <tbody>
        {pair.rounds.map(({ left, right }, round) => (
          <tr key={round}>
            <th scope="row">{round + 1}</th>
            <td>{milliseconds().format(left)}</td>
            <td>{milliseconds().format(right)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row">Środek</th>
          <td>{milliseconds().format(middleTime(pair, 'left'))}</td>
          <td>{milliseconds().format(middleTime(pair, 'right'))}</td>
        </tr>
      </tfoot>
    </table>
  ));
}

const speedSections: LegalSection[] = [
  {
    id: 'co-mierzymy',
    title: 'Co mierzymy',
    content: (
      <p>
        Czas pracy procesora, jakiego potrzebuje kod, żeby policzyć wyniki dla
        tych samych danych. Nie mierzymy, jak szybko ktoś pisał ani kiedy oddał.
        Do pomiaru wchodzą tylko rozwiązania, które przeszły testy: szybki, ale
        błędny kod nie ma miejsca w rankingu.
      </p>
    ),
  },
  {
    id: 'rundy',
    title: 'Dlaczego rundami',
    content: (
      <>
        <p>
          Ten sam program w Javie za każdym razem działa odrobinę inaczej, bo
          komputer robi w tle też inne rzeczy. Jeden pomiar to loteria. Dlatego
          mierzymy rundami:
        </p>
        <ul>
          <li>
            w każdej rundzie każde rozwiązanie działa raz, a wzorzec
            prowadzącego dwa razy;
          </li>
          <li>
            kolejność losujemy w każdej rundzie od nowa, żeby nikt nie trafiał
            stale na lepszą chwilę;
          </li>
          <li>
            porównujemy czasy z tej samej rundy, a nie z różnych chwil dnia;
          </li>
          <li>
            jeśli dwa pomiary wzorca różnią się o ponad 22%, runda się nie
            liczy: coś przeszkadzało komputerowi.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'kiedy-szybszy',
    title: 'Kiedy mówimy, że coś jest szybsze',
    content: (
      <>
        <p>
          Różnica musi mieć co najmniej 5% i powtarzać się na tyle równo, żeby
          przypadek był mało prawdopodobny. Sprawdzamy to po 8 rundach. Jeśli
          wynik nie jest pewny, mierzymy dalej: do 12, 16, a najwyżej 24 rund.
          Gdy i wtedy nie da się rozstrzygnąć, ta różnica nikomu nie pogarsza
          miejsca.
        </p>
        <p>
          Miejsce to 1 + liczba osób, których kod jest na pewno szybszy. Dlatego
          dwie osoby o podobnych czasach mogą mieć miejsca 1 i 2: od tej drugiej
          ktoś był na pewno szybszy, a przy pierwszej nie dało się tego
          potwierdzić.
        </p>
        <p>
          Dla ciekawych: to test rangowanych znaków Wilcoxona na różnicach
          wewnątrz rund, z poprawką Holma na liczbę porównań. Ryzyko, że
          ktokolwiek dostanie miejsce gorsze, niż wynika z prawdziwych czasów,
          trzymamy poniżej 5% na całe zadanie.{' '}
          <Link to={proofPath}>Zobacz dowód</Link>, krok po kroku, i próby, w
          których chcieliśmy go złamać.
        </p>
      </>
    ),
  },
  {
    id: 'czego-nie-mowi',
    title: 'Czego pomiar nie mówi',
    content: (
      <ul>
        <li>Czy kod jest czytelny i dobrze napisany. To oceni prowadzący.</li>
        <li>
          Jak kod zachowa się na danych, których nie było w testach, na przykład
          sto razy większych.
        </li>
        <li>
          Ile milisekund wyjdzie na Twoim komputerze. Liczy się stosunek czasów,
          a nie same liczby.
        </li>
      </ul>
    ),
  },
  {
    id: 'pomiary-ze-strony-glownej',
    title: 'Pomiary ze strony głównej',
    content: (
      <>
        <p>
          Dwie pary z zakładu „Które rozwiązanie jest szybsze?” zmierzyliśmy na
          jednym komputerze w Javie 21, w ośmiu rundach, w losowej kolejności.
          Oto wszystkie czasy, bez poprawiania:
        </p>
        <Measured />
      </>
    ),
  },
  {
    id: 'silnik-javy',
    title: 'Jak sprawdziliśmy silnik Javy w edytorze',
    content: (
      <>
        <p>
          Edytor sam podkreśla błędy, zanim kod trafi do kompilatora. Żeby
          wiedzieć, czy się nie myli, wzięliśmy poprawne programy, zepsuliśmy je
          losowo na 6400 sposobów i porównaliśmy wskazania z prawdziwym
          kompilatorem Javy.
        </p>
        <ul>
          <li>
            Fałszywe błędy, czyli podkreślony dobry kod: <strong>0</strong>.
          </li>
          <li>
            Przeoczone błędy: <strong>352</strong>. Te znajdzie dopiero
            kompilator po kliknięciu Run.
          </li>
        </ul>
        <p>
          To wybór: wolimy czegoś nie podkreślić, niż uczyć, że dobry kod jest
          zły.
        </p>
      </>
    ),
  },
];

const contents = {
  '/dla-prowadzacych': teacherSections,
  '/jak-mierzymy-szybkosc': speedSections,
  '/dowod-uczciwosci': proofSections,
} as const;

/**
 * „Dla prowadzących”, „Jak mierzymy szybkość” and „Dowód uczciwości”: what a lecturer asks before
 * trying, on the documents' layout. What stands here is what the software does: a changed limit, rule or measure
 * needs its sentence changed too.
 */
export function GuidePage({ path }: { path: keyof typeof contents }) {
  const { key, state } = useLocation();
  // As between the documents (LegalPages): picked in the switch, only the panel changes.
  const [entry, setEntry] = useState({ path, key });
  if (entry.path !== path)
    setEntry({ path, key: state?.fromSwitch === true ? entry.key : key });
  return (
    <>
      <LegalLayout
        key={entry.key}
        badge="Przewodnik"
        pages={guides}
        sections={contents[path]}
      />
      {/* The longest of the three, with its formulas: a sixth of a second of the switch to it on a slow computer. */}
      {path !== proofPath && (
        <DrawnAhead
          name="proof"
          delay={1500}
          load={() => Promise.resolve(<GuidePage path={proofPath} />)}
        />
      )}
    </>
  );
}
