# Narzędzia edytora Javy

Edytor Javy w CodeLobby ma działać jak IntelliJ IDEA. Te narzędzia sprawdzają to na prawdziwym IntelliJ.

## `intellij-oracle/`: IntelliJ jako wzorzec

Projekt Gradle z frameworkiem testowym IntelliJ (`LightJavaCodeInsightFixtureTestCase`). Uruchamia silnik podpowiedzi i podświetlania błędów bez okna IDE.

Pliki przypadków mają bloki `=== id | complete | highlight | insert:<element>`, po których następuje plik Java z `<caret>` w miejscu kursora. Wynik zapisuje się do JSON:
- lista podpowiedzi w kolejności wyświetlania: tekst, ogon, typ, pogrubienie;
- błędy: zakres i komunikat;
- tekst po wstawieniu elementu.

```
node cases.mjs        # cases.txt / cases.json: podpowiedzi i błędy, ok. 2300 przypadków
node inserts.mjs      # inserts.txt / inserts.json: tekst po wstawieniu
node errors.mjs       # chunk-e1.txt / errors.json: kolejne scenariusze błędów
gradle test -Pcases=<cases.txt> -Pout=<oracle.json> -Pjdk=<JAVA_HOME> [-Pide=<IntelliJ>]
```

Wymaga zainstalowanego IntelliJ IDEA 2025.3 i JDK 21. Pierwsze uruchomienie indeksuje JDK i trwa kilka minut.

Duże pliki lepiej dzielić na paczki i puszczać po kolei. `run-chunks.sh` pomija paczki, które mają już wynik:

```
node split.mjs cases.txt c 300
node split.mjs inserts.txt i 200
ORACLE_DIR=. JAVA_HOME=<JDK 21> bash run-chunks.sh
```

### Porównanie z edytorem

`compare/` liczy, ile przypadków edytor robi tak samo jak IntelliJ. Uruchamia się z katalogu głównego repozytorium:

```
ORACLE_DIR=tools/intellij-oracle npx vitest run --config tools/intellij-oracle/compare/vitest.config.ts
```

Wypisuje wyniki i zapisuje różnice w `compare.json`, `inserts-compare.txt` i `errors-compare.txt`.

IntelliJ w tym trybie nie ma historii użycia ani rankingu ML. W prawdziwym IDE kilka pozycji może więc stać w innej kolejności.

## `jdk-api/`: model JDK edytora

Program `Extract.java` czyta źródła JDK (`lib/src.zip`) przez API drzew javac. Wypisuje publiczne API wybranych pakietów: klasy, metody z nazwami parametrów, generyki, `throws` i `@Deprecated`.

`gen.mjs` zamienia ten wynik na `src/features/workspace/java/jdkData.ts`.

```
java Extract.java <JDK>/lib/src.zip api.txt names.txt
node gen.mjs api.txt names.txt ../../src/features/workspace/java/jdkData.ts
```
