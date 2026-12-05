# Auto-Scheduler — Considerazioni Conclusive (Documento di Sintesi)

## 1. Adeguatezza dei framework scelti e difficoltà incontrate

L'accoppiata **Spring Boot** (back-end) e **React con TypeScript e Vite** (front-end) si è dimostrata molto adatta alla natura di *Auto-Scheduler*.

Sul lato server, la separazione in layer (`@RestController`, `@Service`, `JpaRepository`) ha permesso di isolare completamente il motore euristico (`HeuristicSchedulerService`) dalle regole CRUD e dai controlli di autorizzazione. L'uso di **Spring Data JPA** con database **H2 su file** ha velocizzato lo sviluppo evitando configurazioni infrastrutturali complesse, mantenendo però il codice disaccoppiato dal DBMS specifico: in prospettiva, migrare verso PostgreSQL richiederebbe la sola sostituzione del driver in `pom.xml` e della stringa JDBC in `application.properties`, senza modificare entità o logica di business.

Sul lato client, **React + TypeScript** ha reso gestibile una UI ad alta densità di stato condiviso (calendario settimanale, barre di stress, pannello di dettaglio giornaliero e backlog filtrabile). La tipizzazione statica dei DTO ha intercettato a tempo di compilazione eventuali disallineamenti tra contratto REST e componenti, mentre la composizione dichiarativa ha consentito di riutilizzare gli stessi componenti di visualizzazione (`DailyStressMeter`, `WeeklyCalendarGrid`, `DayDetailPanel`) e i form modali (`TaskFormModal`, `CommitmentFormModal`) sia nella vista Studente sia nella vista Coordinatore/Tutor.

Le principali difficoltà operative emerse durante lo sviluppo sono state:
* **Gestione della semantica di `fetch()` e del CORS:** configurare esplicitamente `CorsConfig` per lo scambio tra `localhost:5173` e `localhost:8080` e centralizzare il controllo di `!response.ok` in un client tipizzato (`client.ts`), poiché `fetch()` non rigetta la Promise su errori HTTP `400`, `401`, `403` o `404`.
* **Incoerenze tra fuso orario e date ISO:** evitare conversioni UTC implicite (`Date.toISOString()`) sul front-end introducendo utility dedicate in ora locale (`dateUtils.ts`), così che l'inizio settimana coincida sempre con il `LocalDate` gestito da Spring.
* **Nomenclatura dei metodi derivati in Spring Data JPA e modularizzazione degli stili:** prestare attenzione alla corrispondenza esatta tra i nomi dei metodi nei repository e gli attributi delle `@Entity`, e suddividere il CSS iniziale monolitico in fogli modulari per area funzionale (`base.css`, `calendar-and-stress.css`, `forms-and-modals.css`, ecc.) per mantenerlo leggibile.

---

## 2. Idee di deployment per la pubblicazione

Per rendere l'applicazione fruibile pubblicamente online con costi contenuti e architettura pulita si può adottare un deployment separato tra front-end statico e API back-end:

* **Front-end (React + Vite):** generazione del bundle statico tramite `npm run build` e pubblicazione su un servizio CDN come **Vercel**, **Netlify** o **Cloudflare Pages**, con variabile d'ambiente `VITE_API_BASE_URL` puntata al dominio HTTPS del back-end.
* **Back-end (Spring Boot):** impacchettamento dell'applicazione in un container **Docker** (immagine basata su JDK 25) eseguito su una piattaforma PaaS come **Render**, **Railway** o **Fly.io**, dietro terminazione HTTPS/TLS.
* **Database:** sostituzione di H2 su file con un'istanza gestita di **PostgreSQL** (es. Neon, Supabase o PostgreSQL integrato su Railway), sostituendo `ddl-auto=update` con `ddl-auto=validate` e gestendo l'evoluzione dello schema tramite migrazioni versionate con **Flyway**.

---

## 3. Strumenti ulteriori necessari per completare la visione completa

Il Proof-of-Concept implementa integralmente i casi d'uso centrali (UC1 e UC2), lasciando a fasi successive gli strumenti necessari per coprire la visione completa descritta nel Documento di Visione:

* **Sicurezza e autenticazione di produzione:** sostituzione della mappa di sessioni in memoria (`ConcurrentHashMap`) e delle password in chiaro demo con **Spring Security**, hashing delle password tramite **BCrypt** e token **JWT** firmati con scadenza e refresh token (oppure sessioni distribuite su **Redis**).
* **Stima assistita da AI (UC4):** integrazione lato server di un modello LLM (via API o servizio dedicato) per stimare automaticamente durata, categoria e livello di stress a partire da una descrizione in linguaggio naturale del compito, lasciando comunque all'utente la conferma finale.
* **Estensione mobile e notifiche (UC3):** packaging della SPA tramite **Capacitor** (Android/iOS) o trasformazione in **Progressive Web App (PWA)** con notifiche push/locali per ricordare l'inizio dei blocchi e registrare il completamento in un tap.
* **Aggiornamenti real-time e interoperabilità:** introduzione di **WebSocket / Server-Sent Events** per notificare istantaneamente allo studente l'assegnazione di un vincolo obbligatorio da parte del tutor, e import/export in formato **iCalendar (`.ics`)** o integrazione con Google Calendar per sincronizzare automaticamente gli orari delle lezioni universitarie.

---

## 4. Problematiche su scala reale

Passando da un PoC locale a un servizio multi-utente su scala universitaria o pubblica emergerebbero criticità specifiche da affrontare in fase di ingegnerizzazione:

* **Carico CPU del motore euristico:** l'esecuzione simultanea di `HeuristicSchedulerService` da parte di migliaia di studenti (es. il lunedì mattina) può saturare i thread HTTP di Tomcat. In produzione occorre introdurre **rate limiting**, code asincrone (es. RabbitMQ/Kafka con worker dedicati) o spostare l'anteprima euristica lato client lasciando al server validazione e salvataggio definitivo.
* **Persistenza e concorrenza:** H2 su file non supporta scritture concorrenti ad alta intensità né istanze replicate del back-end; servono un DBMS client-server (PostgreSQL) con indici mirati su `(owner_user_id, block_date)` e gestione del locking ottimistico (`@Version`) per evitare sovrascritture quando studente e tutor intervengono contemporaneamente.
* **Sicurezza e privacy dei dati:** la pianificazione settimanale e i parametri di stress cognitivo costituiscono informazioni personali sensibili (abitudini, orari, fragilità nel carico di lavoro). Sono indispensabili traffico cifrato **HTTPS**, configurazione **CORS** ristretta al solo dominio di produzione, protezione contro brute-force sul login, audit log degli accessi dei tutor e conformità al **GDPR** (minimizzazione dei dati e diritto alla cancellazione).
* **Traffico di rete e responsiveness:** su dispositivi mobili o reti lente conviene ridurre i payload duplicati (ad esempio evitando il ricaricamento completo della settimana dopo il cambio stato di un singolo blocco) e supportare il caching selettivo e layout pienamente responsive per schermi stretti.

---

## 5. Ricadute su accessibilità e inclusività sociale

Sul piano dell'**inclusività sociale**, uno strumento basato su un budget esplicito di stress cognitivo offre un beneficio concreto non solo agli studenti fuori sede o lavoratori con tempo frammentato, ma anche a persone che affrontano **disfunzione esecutiva** (es. ADHD), ansia da pianificazione o rischio di *burnout*: delegare al motore la scelta di *quando* collocare i compiti riduce la *decision paralysis* e rende visibile in modo oggettivo il sovraccarico prima che diventi insostenibile. Inoltre, la vista del tutor permette di accorgersi precocemente di studenti in sovraccarico anziché accumulare consegne alla cieca.

Al tempo stesso, un'applicazione ricca di griglie temporali, colori e modali presenta rischi concreti di **barriere di accessibilità** per utenti con disabilità temporanee o permanenti:
* **Daltonismo e ipovisione:** affidare lo stato del budget di stress o le categorie al solo colore escluderebbe gli utenti con deficit cromatici. Nel PoC questo rischio è stato mitigato affiancando sempre alle barre di `DailyStressMeter` etichette testuali esplicite (`Balanced`, `High`, `OVERLOAD`) e il rapporto numerico (`totale / budget`); in una versione matura andrebbe verificato sistematicamente il contrasto WCAG AA/AAA e aggiunta una modalità ad alto contrasto.
* **Navigazione da tastiera e screen reader:** chi usa solo la tastiera o uno screen reader può avere difficoltà in una griglia a 7 colonne e nei modali. Nel PoC sono stati usati ruoli semantici (`main`, `nav`, `aside`, `role="dialog"`, `role="alert"`, `aria-pressed`) e colonne attivabili da tastiera (`tabIndex`, `Enter`/`Space`); per la piena conformità WCAG 2.1 AA restano necessari il *focus trap* completo nei modali, la chiusura con tasto `Esc`, la gestione del focus di ritorno alla chiusura e scorciatoie dedicate per muoversi tra i giorni.
* **Rischio di sorveglianza percepita:** l'asimmetria tra Studente e Coordinatore richiede trasparenza chiara su quali dati il tutor può vedere (solo carico aggregato e calendario di studio, senza dettagli medici o personali estranei), evitando che uno strumento di supporto venga percepito come controllo invasivo.
