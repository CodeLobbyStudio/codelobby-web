import { onceNeeded } from '../../../shared/onceNeeded';
import { TransitionLink as Link } from '../../../shared/components/TransitionLink';
import type { LegalSection } from '../legal/LegalLayout';
import { methodPath } from './guides';
import { Claim, Formula, V } from './ProofParts';
import {
  audit,
  copies,
  machines,
  review,
  simulations,
  type SimulationRow,
} from './proofNumbers';

/** „2 160 000”, with a space that does not break. */
const count = onceNeeded(() => new Intl.NumberFormat('pl-PL'));
const percent = (value: number, digits = 3) =>
  value.toLocaleString('pl-PL', {
    maximumSignificantDigits: digits,
  }) + '%';
const times = onceNeeded(
  () =>
    new Intl.NumberFormat('pl-PL', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
);

const total = (rows: readonly SimulationRow[], key: 'rankings' | 'wrong') =>
  rows.reduce((sum, row) => sum + row[key], 0);

export const proofSections: LegalSection[] = [
  {
    id: 'co-dowodzimy',
    title: 'Co dowodzimy',
    content: (
      <>
        <p>
          Ranking szybkości wpływa na to, jak ktoś zostanie oceniony. Dlatego
          nie wystarczy nam, że „zwykle działa”. Poniżej jest dowód, że trzyma
          się jednej obietnicy, i wyniki prób, w których staraliśmy się ją
          złamać.
        </p>
        <Claim kind="Twierdzenie">
          Przy założeniach Z1 i Z2 z prawdopodobieństwem co najmniej{' '}
          <strong>95%</strong> w całym rankingu zadania naraz{' '}
          <strong>nikt nie dostaje miejsca gorszego</strong>, niż wynika z
          prawdziwego czasu jego programu.
        </Claim>
        <p className="proof-signed">
          Dowód sprawdził <strong>{review.name}</strong>, {review.role},{' '}
          {review.date}.
        </p>
        <p>
          Chodzi o wszystkich w rankingu jednocześnie, a nie o każdego z osobna.
          Prawdziwe miejsce to 1 + liczba uczestników, których programy mają
          krótszy prawdziwy czas. Dowód nie zakłada, że błędy mają rozkład
          normalny ani że komputer jest cichy. Korzysta głównie z tego, że
          kolejność w każdej rundzie losujemy.
        </p>
      </>
    ),
  },
  {
    id: 'oznaczenia',
    title: 'Oznaczenia',
    content: (
      <>
        <p>
          Sam przebieg pomiaru opisujemy na stronie{' '}
          <Link to={methodPath}>„Jak mierzymy szybkość”</Link>. Tu wystarczy
          kilka oznaczeń:
        </p>
        <ul>
          <li>
            <V of="k" /> to liczba różnych programów, a <V of="n" /> liczba
            rund: 8, 12, 16 albo 24;
          </li>
          <li>
            <V of="t" at="i" /> to prawdziwy czas programu <V of="i" />, czyli
            taki, jaki dałby pomiar bez żadnych zakłóceń;
          </li>
          <li>
            <V of="T" at="ir" /> to czas zmierzony w rundzie <V of="r" />;
          </li>
          <li>
            <V of="m" /> to próg różnicy, co najmniej 1,05, a{' '}
            <span className="proof-together">
              <V of="δ" /> = ln <V of="m" />
            </span>
            . Ustalamy go przed rundami, w osobnych pomiarach wzorca.
          </li>
        </ul>
        <p>
          Program jest <strong>potwierdzony jako szybszy</strong> od drugiego
          dopiero wtedy, gdy test z kroków 2–4 odrzuci przypuszczenie, że nie
          jest szybszy o więcej niż próg. Miejsce programu liczymy tak:
        </p>
        <Formula>
          miejsce(
          <V of="i" />) = 1 + liczba uczestników potwierdzonych jako szybsi od{' '}
          <V of="i" />
        </Formula>
        <p>
          Programy, które różnią się tylko komentarzami i układem tekstu,
          mierzymy raz, więc mają to samo miejsce.
        </p>
      </>
    ),
  },
  {
    id: 'zalozenia',
    title: 'Założenia',
    content: (
      <>
        <p>
          Zmierzony czas zapisujemy jako prawdziwy czas razy dwa zakłócenia:{' '}
          <span className="proof-inline">
            <V of="T" at="ir" /> = <V of="t" at="i" /> · <V of="S" at="ir" /> ·{' '}
            <V of="U" at="ir" />
          </span>
          . O każdym zakładamy jedną rzecz.
        </p>
        <ul>
          <li>
            <strong>
              Z1. Zakłócenie z zewnątrz należy do chwili, a nie do programu.
            </strong>{' '}
            <V of="S" at="ir" /> to wpływ komputera: jego zegar, temperatura,
            inna praca w tle. Gdyby dwa programy zamieniły się miejscami w
            rundzie, zamieniłyby się też tymi zakłóceniami. Pilnujemy tego,
            uruchamiając każdy w nowej piaskownicy i nowej Javie, pojedynczo.
          </li>
          <li>
            <strong>Z2. Własne wahania programu są symetryczne.</strong>{' '}
            <V of="U" at="ir" /> to nierówna praca samego programu, na przykład
            sprzątanie pamięci. Zakładamy, że wydłuża i skraca czas o ten sam
            czynnik jednakowo często, niezależnie w każdym uruchomieniu. Każdy
            program może mieć wahania innej wielkości.
          </li>
        </ul>
        <p>
          Zakłócenia z zewnątrz mogą być dowolnie duże i różne w każdej chwili,
          a ich rozkładu nie musimy znać. Że wahania są proporcjonalne do czasu,
          a nie stałe, zmierzył na programach z olimpiady informatycznej M.
          Mareš [1].
        </p>
      </>
    ),
  },
  {
    id: 'symetria',
    title: 'Krok 1: losowanie daje symetrię',
    content: (
      <>
        <p>
          Dla dwóch programów <V of="i" /> i <V of="j" /> bierzemy różnicę
          zakłóceń w tej samej rundzie:{' '}
          <span className="proof-inline">
            <V of="D" at="r" /> = ln(
            <V of="S" at="ir" />
            <V of="U" at="ir" />) − ln(
            <V of="S" at="jr" />
            <V of="U" at="jr" />)
          </span>
          .
        </p>
        <Claim
          kind="Lemat 1"
          proof={
            <>
              <p>
                Ustalmy wszystko, co działo się z komputerem w rundzie{' '}
                <V of="r" />, i to, w jakiej kolejności biegły pozostałe
                programy. Zostają dwa wolne miejsca dla <V of="i" /> i{' '}
                <V of="j" />. Kolejność losujemy, więc oba ustawienia są tak
                samo prawdopodobne, a z Z1 zamiana zmienia ln{' '}
                <V of="S" at="ir" /> − ln <V of="S" at="jr" /> na liczbę
                przeciwną. Ta część jest więc symetryczna wokół zera. Część ln{' '}
                <V of="U" at="ir" /> − ln <V of="U" at="jr" /> jest symetryczna
                z Z2. Suma dwóch niezależnych symetrycznych liczb jest
                symetryczna.
              </p>
              <p>
                Każdą rundę losujemy osobno, stąd niezależność. Rundę odrzucamy
                tylko na podstawie dwóch pomiarów wzorca, których zamiana{' '}
                <V of="i" /> z <V of="j" /> nie rusza. Pomiar powtarzamy tylko
                po awarii samego silnika. Program, który sam nie skończył
                poprawnie albo nie oddał wszystkich odpowiedzi, od razu wypada z
                rankingu, bo zostawianie mu tylko udanych prób ukryłoby jego
                wolne chwile.
              </p>
            </>
          }
        >
          Znaki liczb <V of="D" at="1" />, …, <V of="D" at="n" /> to niezależne
          rzuty symetryczną monetą, bez względu na to, jak duże są te liczby.
        </Claim>
      </>
    ),
  },
  {
    id: 'jeden-test',
    title: 'Krok 2: jedno porównanie',
    content: (
      <>
        <p>
          Sprawdzamy przypuszczenie „<V of="i" /> nie jest szybszy od{' '}
          <V of="j" /> o więcej niż próg”. Bierzemy liczby{' '}
          <span className="proof-inline">
            <V of="X" at="r" /> = ln <V of="T" at="ir" /> − ln{' '}
            <V of="T" at="jr" /> + <V of="δ" />
          </span>
          , ustawiamy je od najmniejszej do największej co do wartości
          bezwzględnej i dodajemy numery tych, które są dodatnie. To statystyka
          Wilcoxona <V of="W" /> [2]. Mała wartość <V of="W" /> świadczy o tym,
          że <V of="i" /> jest szybszy.
        </p>
        <Claim
          kind="Lemat 2"
          proof={
            <>
              <p>
                Skoro przypuszczenie jest prawdziwe, to ln(
                <V of="t" at="i" />/<V of="t" at="j" />) + <V of="δ" /> ≥ 0,
                więc <V of="X" at="r" /> ≥ <V of="D" at="r" /> w każdej rundzie.{' '}
                <V of="W" /> to także liczba par rund (także rundy z samą sobą),
                w których średnia dwóch wartości jest nieujemna, zatem nie
                maleje, gdy wartości rosną. Stąd <V of="W" /> jest co najmniej
                tak duże, jak ta sama statystyka <V of="W" at="0" /> policzona
                dla <V of="D" at="1" />, …, <V of="D" at="n" />.
              </p>
              <p>
                Z Lematu 1 każdy z numerów 1, …, <V of="n" /> wchodzi do sumy{' '}
                <V of="W" at="0" /> niezależnie z szansą ½. Dlatego
              </p>
              <Formula>
                P(
                <V of="W" /> ≤ <V of="w" />) ≤ P(
                <V of="W" at="0" /> ≤ <V of="w" />) = <V of="F" />(<V of="w" />)
                ={' '}
                <span className="proof-fraction">
                  <span>
                    liczba podzbiorów {'{'}1, …, <V of="n" />
                    {'}'} o sumie najwyżej <V of="w" />
                  </span>
                  <span>
                    2<sup>n</sup>
                  </span>
                </span>
              </Formula>
              <p>
                Wartością <V of="p" /> jest <V of="F" />(<V of="W" />
                ), a <V of="F" /> rośnie, więc P(
                <V of="p" /> ≤ <V of="α" />) ≤ <V of="α" />. Gdy jakieś wartości
                są równe albo równe zeru, kod zalicza je na niekorzyść
                odrzucenia, co tylko powiększa <V of="W" />.
              </p>
            </>
          }
        >
          Jeśli przypuszczenie jest prawdziwe, to test odrzuci je z
          prawdopodobieństwem najwyżej <V of="α" />.
        </Claim>
        <p>
          Funkcję <V of="F" /> liczymy dokładnie, a nie w przybliżeniu. Dla 8,
          12, 16 i 24 rund sprawdziliśmy ją, przeglądając po kolei wszystkie
          podzbiory, dla 24 rund jest ich {count().format(2 ** 24)}.
        </p>
      </>
    ),
  },
  {
    id: 'wiele-porownan',
    title: 'Krok 3: wszystkie pary naraz',
    content: (
      <>
        <p>
          Przy <V of="k" /> programach takich przypuszczeń jest{' '}
          <span className="proof-inline">
            <V of="M" /> = <V of="k" />(<V of="k" /> − 1)
          </span>
          . Gdyby każde sprawdzać z osobna, przy wielu próbach któreś odrzucenie
          byłoby pomyłką prawie na pewno. Dlatego stosujemy metodę Holma [3]:
          wartości <V of="p" /> ustawiamy od najmniejszej, a <V of="s" />
          -tą porównujemy z{' '}
          <span className="proof-inline">
            <V of="α" />
            /(
            <V of="M" /> − <V of="s" /> + 1)
          </span>
          . Przy pierwszej, która się nie mieści, przestajemy.
        </p>
        <Claim
          kind="Lemat 3"
          proof={
            <p>
              Niech prawdziwych przypuszczeń będzie <V of="M" at="0" />.
              Załóżmy, że odrzuciliśmy któreś z nich, i weźmy pierwsze takie, na
              miejscu <V of="s" />. Przed nim stoją same fałszywe, więc{' '}
              <V of="s" /> − 1 ≤ <V of="M" /> − <V of="M" at="0" />, a próg
              wynosił najwyżej <V of="α" />/<V of="M" at="0" />. Zatem któreś z{' '}
              <V of="M" at="0" /> prawdziwych przypuszczeń ma <V of="p" /> ≤{' '}
              <V of="α" />/<V of="M" at="0" />. Z Lematu 2 i dodania szans
              prawdopodobieństwo tego to najwyżej <V of="M" at="0" /> ·{' '}
              <V of="α" />/<V of="M" at="0" /> = <V of="α" />. Zależność między
              porównaniami nie ma znaczenia. Gdy jakiś program wypadnie w
              trakcie, <V of="M" /> zostaje takie jak na początku, więc to samo
              rozumowanie obejmuje tych, którzy zostali.
            </p>
          }
        >
          Prawdopodobieństwo, że metoda Holma odrzuci choć jedno prawdziwe
          przypuszczenie, to najwyżej <V of="α" />.
        </Claim>
      </>
    ),
  },
  {
    id: 'kilka-spojrzen',
    title: 'Krok 4: kilka spojrzeń na wynik',
    content: (
      <>
        <p>
          Na wynik patrzymy po 8, 12, 16 i 24 rundach i kończymy, gdy wszystko
          jest rozstrzygnięte. Zaglądanie w trakcie zwiększa szansę pomyłki,
          więc całe 5% dzielimy z góry:
        </p>
        <Formula>2,5% + 1% + 0,75% + 0,75% = 5%</Formula>
        <Claim
          kind="Lemat 4"
          proof={
            <p>
              Po każdym spojrzeniu szansa pomyłki nie przekracza jego części
              (Lemat 3). Szansa, że pomyłka zdarzy się przy którymkolwiek, nie
              przekracza sumy. Ogłoszony wynik pochodzi z jednego z tych
              spojrzeń, więc nie ma znaczenia, przy którym i dlaczego
              skończyliśmy, także gdy zabrakło czasu.
            </p>
          }
        >
          Prawdopodobieństwo, że w ogłoszonym rankingu choć jedna para jest
          błędnie potwierdzona, to najwyżej 5%.
        </Claim>
      </>
    ),
  },
  {
    id: 'dowod-twierdzenia',
    title: 'Dowód twierdzenia',
    content: (
      <>
        <p>
          Z Lematu 4 z prawdopodobieństwem co najmniej 95% każdy program
          potwierdzony jako szybszy naprawdę jest szybszy, i to o więcej niż
          próg. Wtedy dla każdego uczestnika <V of="i" />:
        </p>
        <Formula>
          <span>
            miejsce(
            <V of="i" />) = 1 + liczba potwierdzonych jako szybsi
          </span>{' '}
          <span>≤ 1 + liczba naprawdę szybszych</span>{' '}
          <span>
            = prawdziwe miejsce(
            <V of="i" />)
          </span>
        </Formula>
        <p>
          Miejsce nie jest więc gorsze od prawdziwego, dla wszystkich naraz.{' '}
          <span className="proof-end" aria-label="koniec dowodu">
            ∎
          </span>
        </p>
        <p>
          Tak samo wynika, że prawdziwe miejsce mieści się w zakresie miejsc,
          który podajemy obok wyniku: górny koniec to liczba uczestników bez
          tych, którzy są potwierdzeni jako wolniejsi.
        </p>
        <p>
          Twierdzenie dotyczy tylko miejsc. Porównania z wzorcem i przedziały
          procentowe przy czasach są orientacyjne: pokazują, jak bardzo pomiary
          się wahały, a obietnica 5% ich nie obejmuje. Na miejsca wpływają
          najwyżej tym, po ilu rundach kończymy, a to obejmuje Lemat 4.
        </p>
      </>
    ),
  },
  {
    id: 'proba-kodu',
    title: 'Próba na naszym kodzie',
    content: (
      <>
        <p>
          Dowód dotyczy metody, a pomylić się można jeszcze w programie. Dlatego
          prawdziwy kod rankingu dostał wymyślone programy o znanych czasach i{' '}
          {simulations.length} rodzajów zakłóceń. Także takie przypadki, w
          których najłatwiej o pomyłkę: programy różniące się dokładnie o próg,
          awarie w trakcie i równe czasy.
        </p>
        <p>
          Liczyliśmy surowiej, niż obiecuje twierdzenie: pomyłką było już
          ogłoszenie, że ktoś jest szybszy o więcej niż próg, gdy jest szybszy
          dokładnie o próg.
        </p>
        <div className="proof-table">
          <table className="guide-rounds">
            <caption>
              {count().format(total(simulations, 'rankings'))} rankingów po 2, 5
              i 19 uczestników, tyle samo w każdym wierszu
            </caption>
            <thead>
              <tr>
                <th scope="col">Zakłócenia</th>
                <th scope="col">Najgorszy przypadek*</th>
                <th scope="col">Gorsze miejsce</th>
              </tr>
            </thead>
            <tbody>
              {simulations.map((row) => (
                <tr key={row.name}>
                  <th scope="row">{row.name}</th>
                  <td>{times().format(row.worst)}%</td>
                  <td>{count().format(row.wrong)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="proof-note">
          * Najwyższa częstość pomyłek wśród dwunastu sytuacji w wierszu, a
          właściwie górna granica jej prawdziwej wartości przy pewności 99%,
          liczona dokładnie z rozkładu dwumianowego. Granica, której nie wolno
          przekroczyć, to 5%. Ostatnia kolumna to liczba rankingów, w których
          ktokolwiek dostał miejsce gorsze od prawdziwego.
        </p>
        <p>
          Sprawdziliśmy też samą próbę: gdy celowo zepsuliśmy metodę, dając jej
          dziesięć razy większy dopuszczalny błąd, symulacja to wykryła.
        </p>
      </>
    ),
  },
  {
    id: 'proba-silnika',
    title: 'Próba na prawdziwym silniku',
    content: (
      <>
        <p>
          Założeń o komputerze nie da się udowodnić na papierze, więc
          sprawdziliśmy je w działaniu.
        </p>
        <ul>
          <li>
            <strong>Ten sam algorytm pod różnymi nazwami.</strong> Daliśmy
            rankingowi {copies.programs} kopii tego samego programu ze
            zmienionymi nazwami zmiennych, żeby nie mógł ich rozpoznać. Każda
            kolejność byłaby pomyłką. W {copies.rankings} rankingach, czyli na{' '}
            {count().format(copies.pairs)} par, nie pomylił się{' '}
            <strong>ani razu</strong>.
          </li>
          <li>
            <strong>Dwa różne komputery.</strong> Zadanie „{machines.task}”
            zmierzyliśmy na serwerze i osobno na laptopie z innym procesorem.
            Czas względem wzorca wyszedł prawie taki sam:
          </li>
        </ul>
        <div className="proof-table">
          <table className="guide-rounds">
            <thead>
              <tr>
                <th scope="col">Rozwiązanie</th>
                <th scope="col">Serwer</th>
                <th scope="col">Laptop</th>
              </tr>
            </thead>
            <tbody>
              {machines.rows.map(({ name, server, laptop }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{times().format(server)}</td>
                  <td>{times().format(laptop)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: 'ocena-testow',
    title: 'A sama ocena testów?',
    content: (
      <>
        <p>
          To, czy odpowiedź jest dobra, nie zależy od losu: porównujemy ją z
          oczekiwaną. (Losowe bywa tylko zmieszczenie się w limicie czasu,
          dlatego przy samej granicy próbujemy do trzech razy i liczymy
          najlepszą próbę.) Trzeba więc sprawdzić, czy nasz silnik nie myli
          dobrej odpowiedzi ze złą. Porównaliśmy go z drugim, niezależnie
          napisanym sędzią:
        </p>
        <ul>
          <li>
            <strong>{audit.tasks} rodzajów zadań</strong> z {audit.topics}{' '}
            działów: od tablic i napisów, przez drzewa, listy i grafy, po
            programowanie dynamiczne i wątki;
          </li>
          <li>
            <strong>{count().format(audit.solutions)} rozwiązań</strong>:
            poprawne i zepsute automatycznie jedną małą zmianą, taką, jaką łatwo
            zrobić przez pomyłkę;
          </li>
          <li>
            <strong>ani jednego innego wyroku</strong>: nie było rozwiązania,
            które jeden sędzia zaliczył, a drugi odrzucił. Przy pewności 99%
            oznacza to, że zdarza się to w mniej niż {percent(audit.upper, 2)}{' '}
            takich rozwiązań. {count().format(audit.otherReason)} rozwiązań
            odrzucili obaj, ale z innego powodu albo w innym teście: na przykład
            pętlę bez końca przerwali w innym miejscu;
          </li>
          <li>
            <strong>{audit.attacks} złośliwych programów</strong>: pętle bez
            końca, zapychanie pamięci i dysku, podrabianie wyników, szukanie
            ukrytych testów, próby wyjścia z piaskownicy. Żaden nie dostał
            zaliczenia oszustwem i żaden nie zepsuł oceny rozwiązaniu, które
            działało obok.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'czego-nie-dowodzimy',
    title: 'Czego to nie dowodzi',
    content: (
      <ul>
        <li>
          Że testy prowadzącego są dobre. Jeśli czegoś nie sprawdzają, błąd
          przejdzie.
        </li>
        <li>
          Że każda prawdziwa różnica zostanie znaleziona. Małych, zwłaszcza
          poniżej 5%, ranking celowo nie ogłasza. Woli remis niż pomyłkę.
        </li>
        <li>
          Że dwa równie szybkie programy zawsze dostaną to samo miejsce. Jeden z
          nich może mieć lepsze, gdy nie udało się potwierdzić, że ktoś trzeci
          jest od niego szybszy. Gorsze od prawdziwego może dostać tylko przez
          pomyłkę, a jej ryzyko to najwyżej 5% na cały ranking.
        </li>
        <li>
          Że silnik wytrzyma każdy możliwy program. Tego nie da się dowieść,
          można tylko próbować go złamać, i robimy to dalej.
        </li>
        <li>
          Że program najszybszy na testach będzie najszybszy na innych danych.
        </li>
        <li>
          Że każdy program spełnia Z2. Taki, który losuje, co robi, może mieć
          czasy bardzo nierówne w jedną stronę i wtedy samo pojęcie prawdziwego
          czasu jest niejasne.
        </li>
      </ul>
    ),
  },
  {
    id: 'zrodla',
    title: 'Źródła',
    content: (
      <>
        <ol className="proof-sources">
          <li>
            M. Mareš,{' '}
            <a href="https://ucw.cz/~mj/papers/fairness.pdf">
              Fairness of Time Constraints
            </a>
            , Olympiads in Informatics 5 (2011), s. 92–102.
          </li>
          <li>
            F. Wilcoxon,{' '}
            <a href="https://doi.org/10.2307/3001968">
              Individual Comparisons by Ranking Methods
            </a>
            , Biometrics Bulletin 1 (1945), s. 80–83.
          </li>
          <li>
            S. Holm,{' '}
            <a href="https://www.jstor.org/stable/4615733">
              A Simple Sequentially Rejective Multiple Test Procedure
            </a>
            , Scandinavian Journal of Statistics 6 (1979), s. 65–70.
          </li>
          <li>
            A. Georges, D. Buytaert, L. Eeckhout,{' '}
            <a href="https://dri.es/files/oopsla07-georges.pdf">
              Statistically Rigorous Java Performance Evaluation
            </a>
            , OOPSLA 2007, s. 57–76. Stąd osobne uruchomienie Javy na każdy
            pomiar.
          </li>
        </ol>
      </>
    ),
  },
];
