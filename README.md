Sennik-App - README
====================

Opis projektu
-------------
Sennik-App to aplikacja webowa do monitorowania snu i dziennego samopoczucia.
Użytkownik wypełnia raport poranny (sen) i wieczorny (ocena dnia, stres, nawyki),
a aplikacja liczy czas snu i DayScore, pokazuje historię i statystyki oraz
rekomendacje: wnioski z własnych danych, kalkulator snu i asystenta (czat).

- backend: FastAPI, PostgreSQL, SQLModel, Alembic (katalog `backend/`)
- frontend: React, TypeScript, Vite, Tailwind CSS, shadcn/ui (katalog `frontend/`)
- aplikację można zainstalować na ekranie głównym telefonu (PWA)

Wymagania
---------
- Python 3.11
- PostgreSQL
- Node.js 24 LTS

Instrukcja uruchamiania
-----------------------

Polecenia backendu uruchamiamy z **głównego katalogu repozytorium** (kod importuje
pakiet `backend`), a migracje z katalogu **`backend/`** (tam jest `alembic.ini`).

1. Sklonuj repozytorium:

       git clone <URL_DO_REPO>
       cd sennik-app

2. Stwórz i aktywuj środowisko wirtualne (w głównym katalogu):

       Windows:
         python -m venv venv
         .\venv\Scripts\Activate.ps1
       Linux/Mac:
         python3 -m venv venv
         source venv/bin/activate

3. Zainstaluj zależności backendu:

       pip install -r backend/requirements.txt

4. Skonfiguruj PostgreSQL:

       CREATE USER sennik_user WITH PASSWORD 'twoje_haslo';
       CREATE DATABASE sennik_db OWNER sennik_user;
       GRANT ALL PRIVILEGES ON DATABASE sennik_db TO sennik_user;

5. Utwórz plik `backend/.env` (nie trafia do repozytorium):

       ENVIRONMENT=dev
       DEBUG=True
       DB_HOST=localhost
       DB_PORT=5432
       DB_NAME=sennik_db
       DB_USER=sennik_user
       DB_PASSWORD=twoje_haslo
       JWT_SECRET=sekretnyklucz
       JWT_ALGORITHM=HS256
       ACCESS_TOKEN_EXPIRE_MINUTES=60
       # Asystent (czat) - opcjonalnie; bez klucza czat odpowiada „chwilowo niedostępny”
       LLM_API_KEY=klucz_openai
       LLM_MODEL=gpt-6-luna

6. Uruchom migracje (z katalogu `backend/`):

       cd backend
       alembic upgrade head
       cd ..

7. Uruchom backend (z głównego katalogu):

       uvicorn backend.main:app --reload

   API działa pod http://127.0.0.1:8000, dokumentacja (Swagger) pod http://127.0.0.1:8000/docs.

8. Uruchom frontend (w drugim terminalu):

       cd frontend
       npm install
       npm run dev

   Aplikacja działa pod http://localhost:5173. Frontend wysyła zapytania na `/api/...`,
   a Vite przekazuje je do backendu na porcie 8000 (`frontend/vite.config.ts`),
   więc nie trzeba ustawiać adresu API.

Telefon i instalacja (PWA)
--------------------------
- Serwer Vite słucha też w sieci domowej: na telefonie w tej samej sieci wpisz
  adres komputera, który `npm run dev` wypisuje jako „Network” (np. http://192.168.1.10:5173).
- Przycisk „Zainstaluj” przeglądarka pokazuje tylko przy połączeniu HTTPS
  (albo na `localhost`). Na komputerze: Chrome na http://localhost:5173,
  ikonka instalacji w pasku adresu. Na telefonie potrzebny jest adres HTTPS,
  np. przez tunel (`cloudflared`).
- Ikony, `manifest.webmanifest` i `sw.js` są w `frontend/public/`.
  Service worker niczego nie zapisuje, więc aplikacja nie działa bez sieci.

Najważniejsze komendy
---------------------

### Backend (Uvicorn)

**uvicorn backend.main:app --reload**
\- uruchamia backend FastAPI z automatycznym przeładowaniem przy zmianach w kodzie
(z głównego katalogu). Na Windowsie przeładowanie czasem się zawiesza - wtedy
zatrzymaj serwer (Ctrl+C) i uruchom go ponownie.

### Frontend (Vite, z katalogu `frontend/`)

**npm install** - instaluje zależności frontendu.

**npm run dev** - uruchamia serwer developerski Vite (http://localhost:5173).

**npm run build** - sprawdza typy i buduje wersję produkcyjną do `frontend/dist/`.

**npm run lint** - sprawdza kod ESLintem.

**npm run format** / **npm run format:check** - formatuje kod Prettierem / sprawdza formatowanie.

### Alembic (migracje, z katalogu `backend/`)

**alembic revision --autogenerate -m "opis zmian"**
\- tworzy nowy plik migracji na podstawie różnic w modelach SQLModel.

**alembic upgrade head**
\- stosuje wszystkie migracje do najnowszej wersji i aktualizuje schemat bazy.

**alembic downgrade -1**
\- cofa bazę danych o jedną migrację wstecz.

### Testy i ewaluacja (z głównego katalogu)

**pytest** - uruchamia testy backendu (`backend/tests/`; czat używa udawanego modelu,
więc testy nie wysyłają zapytań do OpenAI).

**python -m scripts.analysis.evaluate_recommendations** - tabele ewaluacji
rekomendacji na danych syntetycznych (bez bazy danych).

### Git

**git status** - pokazuje zmiany w repozytorium (nowe, zmodyfikowane, usunięte pliki).

**git add .** - dodaje wszystkie zmienione pliki do najbliższego commita.

**git commit -m "opis zmian"** - zapisuje zatwierdzone zmiany w repo jako nowy commit.

**git push origin main** - wysyła commit(y) z lokalnego repo na zdalne repozytorium (gałąź `main`).

**git checkout -b feature/nazwa-funkcji** - tworzy nowy branch i od razu na niego przełącza.

Seedowanie danych testowych
---------------------------

Projekt zawiera lokalny seeder generujący przykładowych użytkowników oraz historię wpisów `DailyLog`.

Seeder jest przeznaczony tylko do środowiska developerskiego/testowego. Przed uruchomieniem upewnij się, że w pliku `backend/.env` masz:

    ENVIRONMENT=dev

Profile użytkowników znajdują się w katalogu:

    scripts/synthetic_data/profiles/

Każdy plik `.json` w tym katalogu opisuje jednego testowego użytkownika, np.:

    scripts/synthetic_data/profiles/example.json

Aby uruchomić seeder, przejdź do głównego katalogu projektu i wykonaj:

    .\venv\Scripts\Activate.ps1
    python -m scripts.synthetic_data.seed

Seeder:

- wczytuje wszystkie profile `.json` z katalogu `profiles`,
- tworzy użytkownika w tabeli `users`,
- hashuje hasło tym samym mechanizmem co zwykła rejestracja,
- generuje historyczne wpisy `DailyLog`,
- wylicza `sleep_duration` i `day_score`,
- pomija użytkownika, jeśli konto z takim adresem e-mail już istnieje.

Po poprawnym uruchomieniu można zalogować się na konto testowe danymi z profilu, np.:

    student.test@example.com
    Test123!

Dane syntetyczne kończą się 1 sierpnia 2026, więc przy dzisiejszej dacie
statystyki z ostatnich 30 dni mogą być puste - wybierz własny zakres dat.
