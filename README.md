# Fantasy_PL – Poengkampen

En responsiv webapp for å registrere og sammenligne poeng mellom Ricekrem og Trust_the_Process?.

## Funksjoner

- Registrer, rediger og slett poeng med dato og valgfritt notat.
- Sammenlign poeng per ISO-uke, kalendermåned og kalenderår.
- Månedlig drikkeregnskap: den som får færrest poeng, skylder vinneren én drikke. Ved uavgjort skylder ingen.
- Registrer drikkekjøp med hva som ble kjøpt, antall, dato, kjøper, mottaker og hvilken måned kjøpet gjelder.
- Et registrert kjøp fra månedens taper til vinner markerer månedens drikkegjeld som gjort opp.
- Last ned JSON-sikkerhetskopi av poeng og drikkekjøp.

## Teknologi

- Next.js App Router, React, TypeScript og Tailwind CSS.
- Ingen database, innlogging, eksterne API-er eller betalte tjenester.
- Data lagres lokalt i nettleseren med `localStorage`.

## Lokal kjøring

Krever Node.js 22.13 eller nyere.

```bash
npm install
npm run dev
```

Åpne [http://localhost:3000](http://localhost:3000).

## Tester og bygg

```bash
npm test
npm run lint
npm run build
```

## Publisering på Vercel

Importer GitHub-repoet `kwaboa/Fantasy_PL` i Vercel, behold standardinnstillingene for Next.js og velg Deploy.

## Lagring

Poeng og drikkekjøp lagres kun i nettleseren som brukes. Data synkroniseres ikke automatisk mellom ulike nettlesere eller enheter. Bruk **Last ned sikkerhetskopi** for å ta vare på registreringene.
