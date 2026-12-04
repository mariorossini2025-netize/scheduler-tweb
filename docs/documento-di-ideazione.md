# Documento di Ideazione — Auto-Scheduler

## 1. Contesto e Attori del Sistema

**Auto-Scheduler** supporta l'organizzazione dello studio universitario bilanciando vincoli temporali e carico cognitivo attraverso un **budget di stress giornaliero**. Il sistema prevede due attori con responsabilità e permessi distinti:

* **Studente (`USER`):** gestisce il proprio profilo di pianificazione, registra impegni fissi e attività flessibili personali, avvia la generazione automatica del calendario settimanale e traccia l'avanzamento dei blocchi pianificati.

* **Tutor / Coordinatore (`COORDINATOR`):** supervisiona un gruppo di studenti assegnati, monitora la sostenibilità del loro carico di stress settimanale e inserisce impegni o consegne obbligatorie (`mandatory`) protette da modifiche unilaterali da parte dello studente.

## 2. Scenari Tipici d'Uso

* **Scenario 1 — Pianificazione settimanale dello studio:** All'inizio della settimana, uno studente universitario deve distribuire lezioni ricorrenti, preparazione agli esami e consegne di progetto senza saturare singole giornate. *(Dispositivo prevalente: desktop/laptop, per gestire con chiarezza la visione d'insieme sull'intera settimana.)*

* **Scenario 2 — Supervisione didattica e vincoli obbligatori:** Un tutor o coordinatore di corso controlla il carico di lavoro settimanale degli studenti che segue e inserisce lezioni, ricevimenti o consegne vincolanti nel loro programma. *(Dispositivo prevalente: desktop/laptop.)*

* **Scenario 3 — Consultazione rapida e avanzamento in mobilità:** Tra una lezione e l'altra, lo studente verifica quale attività affrontare nello slot successivo e registra il completamento del lavoro svolto ricevendo promemoria mirati. *(Dispositivo prevalente: smartphone.)*

* **Scenario 4 — Inserimento rapido con stima assistita:** Lo studente annota un nuovo compito descritto in linguaggio naturale senza saper quantificare in anticipo durata e sforzo cognitivo richiesti. *(Dispositivo prevalente: indifferente tra desktop e smartphone.)*

## 3. Casi d'Uso

Di seguito vengono descritti i casi d'uso per ciascuna tripla *(scenario, attore, obiettivo)*, concentrandosi esclusivamente sui passi sostanziali di dominio.

### UC1 — Gestione personale e auto-pianificazione settimanale

* **Scenario di riferimento:** Scenario 1 — Pianificazione settimanale dello studio

* **Attore:** Studente (`USER`)

* **Obiettivo:** Configurare i propri limiti energetici, gestire impegni fissi e attività flessibili, ottenere automaticamente un piano settimanale sostenibile e tracciarne l'esecuzione.

* **Precondizioni:** Lo studente dispone di un account attivo nel sistema.

* **Passi sostanziali:**

  1. Lo studente accede al sistema con le proprie credenziali e imposta o aggiorna il proprio profilo di pianificazione: budget massimo di stress giornaliero, fascia oraria attiva della giornata e pausa minima tra un blocco e il successivo.

  2. Lo studente inserisce, modifica o elimina i propri impegni fissi ricorrenti (specificando intervallo di date, giorni della settimana, fascia oraria e carico di stress orario) e le proprie attività flessibili (specificando durata stimata, categoria, livello di importanza, stress orario, giorni consentiti, fascia oraria preferita ed eventuale scadenza).

  3. Lo studente avvia la generazione automatica della pianificazione per una settimana selezionata.

  4. Il sistema calcola gli intervalli liberi rispetto agli impegni fissi attivi nella settimana, ordina le attività pendenti in base a obbligatorietà, scadenza e priorità, e le colloca negli slot compatibili rispettando la fascia preferita, le pause minime e il budget di stress giornaliero disponibile.

  5. Il sistema restituisce il calendario settimanale aggiornato insieme all'elenco delle eventuali attività non collocabili, esplicitando per ciascuna la causa dell'impossibilità (esaurimento tempo disponibile o superamento del budget di stress).

  6. Nel corso della settimana, lo studente aggiorna lo stato dei blocchi pianificati marcandoli come completati o saltati.

* **Vincoli e casi limite:** Lo studente non può eliminare né modificare i vincoli temporali o i parametri degli impegni e delle attività contrassegnati come obbligatori dal tutor; può tuttavia segnarli come completati una volta svolti.

### UC2 — Supervisione studenti e assegnazione di vincoli obbligatori

* **Scenario di riferimento:** Scenario 2 — Supervisione didattica e vincoli obbligatori

* **Attore:** Tutor / Coordinatore (`COORDINATOR`)

* **Obiettivo:** Monitorare la sostenibilità del carico di lavoro degli studenti assegnati e imporre impegni o consegne didattiche vincolanti.

* **Precondizioni:** Il tutor accede con credenziali dotate di ruolo `COORDINATOR` e ha almeno uno studente associato.

* **Passi sostanziali:**

  1. Il tutor accede al sistema e consulta l'elenco degli studenti a lui assegnati, visualizzando una sintesi del carico di stress settimanale e dell'avanzamento delle attività di ciascuno.

  2. Il tutor seleziona uno studente specifico per ispezionarne il programma settimanale completo, identificando eventuali giornate sature o attività rimaste non pianificate.

  3. Il tutor assegna allo studente un impegno fisso ricorrente obbligatorio (ad esempio un turno di laboratorio o un ricevimento) oppure un'attività flessibile obbligatoria con relativa scadenza.

  4. Il sistema registra l'elemento con flag di obbligatorietà (`mandatory`), applicando lato server la protezione contro modifiche o cancellazioni da parte dello studente.

  5. In caso di variazioni al calendario didattico, il tutor può rimuovere gli elementi obbligatori da lui precedentemente assegnati.

* **Vincoli di autorizzazione:** Il tutor può consultare e vincolare esclusivamente gli studenti a lui associati; nessuna operazione di supervisione o assegnazione obbligatoria è consentita ad account con ruolo `USER`.

### UC3 — Consultazione giornaliera e notifiche in mobilità

* **Scenario di riferimento:** Scenario 3 — Consultazione rapida e avanzamento in mobilità

* **Attore:** Studente (`USER`)

* **Obiettivo:** Verificare gli impegni imminenti della giornata e aggiornare rapidamente l'avanzamento senza ricalcolare l'intera settimana.

* **Passi sostanziali:**

  1. Lo studente consulta l'elenco ordinato dei blocchi pianificati per la giornata corrente.

  2. Il sistema invia notifiche mirate all'avvio e al termine di ciascun blocco pianificato.

  3. Lo studente conferma il completamento del blocco oppure richiede lo spostamento dell'attività residua in una giornata successiva.

### UC4 — Stima assistita di durata e stress

* **Scenario di riferimento:** Scenario 4 — Inserimento rapido con stima assistita

* **Attore:** Studente (`USER`)

* **Obiettivo:** Ridurre lo sforzo di inserimento manuale ottenendo una stima iniziale coerente di durata, categoria e carico cognitivo.

* **Passi sostanziali:**

  1. Lo studente inserisce una breve descrizione testuale del compito da svolgere.

  2. Il sistema analizza la descrizione tramite un modello di elaborazione del linguaggio naturale e propone valori precompilati per categoria, durata stimata e stress orario.

  3. Lo studente revisiona i valori suggeriti, li adatta se necessario e conferma il salvataggio dell'attività.

## 4. Perimetro del Proof-of-Concept (PoC)

| Caso d'Uso | Attore | Stato nel PoC | Motivazione | 
| ----- | ----- | ----- | ----- | 
| **UC1 — Gestione personale e auto-pianificazione** | Studente (`USER`) | **Incluso** | Copre il cuore algoritmico e di dominio: profilo di stress, ricorrenze, motore euristico lato server e avanzamento dei blocchi. | 
| **UC2 — Supervisione e vincoli obbligatori** | Tutor (`COORDINATOR`) | **Incluso** | Dimostra la separazione reale dei ruoli con controlli autorizzativi lato server e la protezione dei dati vincolati (`mandatory`). | 
| **UC3 — Consultazione e notifiche in mobilità** | Studente (`USER`) | **Escluso** | Richiede packaging mobile nativo e infrastruttura di notifiche push; documentato come evoluzione futura. | 
| **UC4 — Stima assistita via AI** | Studente (`USER`) | **Escluso** | Introduce dipendenze da servizi esterni/modelli LLM non essenziali a validare il motore di scheduling; documentato come evoluzione futura. | 

Gli account dimostrativi per entrambi i ruoli (`COORDINATOR` e `USER`) verranno pre-caricati nel database all'avvio del sistema, escludendo dal PoC i flussi di registrazione pubblica e recupero credenziali.