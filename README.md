# Nacht over Huilenbeek

Een weerwolvenspel voor 4 tot 16 spelers. Iedereen speelt op zijn eigen telefoon en de tv toont een levend 3D-dorp waarin alles gebeurt.

## Spelen

1. Open de pagina op de tv, of op een laptop die aan de tv hangt, en kies **Dit is de tv**.
2. Iedereen scant de QR-code met zijn telefoon.
3. De eerste speler is spelleider: die kiest de rollen en start het spel.

Niemand hoeft zijn ogen dicht te doen. 's Nachts krijgt iedereen een vraag op zijn telefoon, ook spelers zonder gave. Zo valt niemand op. De tv laat 's nachts alleen vaste plekken in het dorp zien, nooit het huis van een speler.

### De burgemeester

Aan het begin kiest het dorp op de telefoon een burgemeester. Bij een gelijke stand beslist het lot. Na elke stemming ziet de burgemeester op de eigen telefoon het briefje van één willekeurige andere speler. Is de burgemeester dood of weggestuurd, dan kiest het dorp de volgende ochtend een nieuwe.

### Stemmen

Stemmen is anoniem. De tv laat alleen zien hoeveel stemmen iemand kreeg. Wie de nacht ervoor wakker bleef, kan wel tikken, maar die stem telt niet. Dat hoort niemand, behalve de burgemeester als die net dat briefje krijgt. Wie te laat stemt, wordt nooit aan de burgemeester getoond. 'Heeft niet gestemd' betekent dus altijd dat iemand wakker is gebleven.

### De nacht

De nacht bestaat uit twee delen.

**Deel 1: je plan.** Iedereen kiest tegelijk op de eigen telefoon:

- slapen: je merkt niets;
- je verstoppen in je eigen huis: je ziet wie er binnenkomt en niemand ziet jou, maar je stem telt de volgende dag niet;
- naar het huis van een ander gaan: je ziet bij naam wie er is, maar niet welke rol iemand heeft;
- je eigen gave: de sterrentoren, een huis bewaken of op jacht gaan.

Daarna krijgt iedereen één vraag over wat er al gebeurd is. Alleen wie naar een ander wil, heeft het goede antwoord nodig. Fout betekent thuis slapen.

**Deel 2: jouw nacht.** Zodra iedereen klaar is, ziet iedereen op de telefoon de beelden van de eigen nacht. Wat je ziet, hangt af van wat de anderen kozen. Daarna kiest de kruidenmenger een drankje, geesten sturen een raaf en de rest tikt aan wie ze verdenken.

Verder geldt:

1. De wolven gaan samen naar één huis en doden iedereen die daar is, of naar de sterrentoren, waar alleen de sterrenkijker gevaar loopt. Een wolf mag ook iets anders doen, als alibi. Is er niemand, dan sterft er niemand.
2. Waar de lantaarnwachter is, is iedereen veilig. De kruidenmenger kan één van de slachtoffers redden. Geliefden die niet op pad gaan, slapen samen in één huis.
3. 's Ochtends hoort iedereen wie er dood is en waar diegene gevonden is.

### Geesten en raven

Wie dood is, speelt verder als geest. Een geest krijgt elke nacht dezelfde vraag als een dorpeling en mag na een goed antwoord een huis in zweven. De geest ziet bij naam wie er is, ook de wolven, maar niet dat het wolven zijn. Een geest heeft geen gave meer en hoort niet door wie hij is gedood.

Elke nacht mag een geest een raaf sturen naar wie hij verdenkt. 's Ochtends zit die raaf op het dak, zonder afzender. Raven tellen niet mee bij de stemming. Dode wolven sturen ook raven en mogen misleiden, dus een raaf is nooit zeker bewijs. Overdag zwijgen geesten en stemmen ze niet. De nacht wacht hooguit 40 seconden op geesten.

Computerspelers vertellen overdag op de tv wat ze zagen. Wolven liegen daarbij.

Stoppen kan altijd: op de tv met de knop **Stoppen** rechtsonder, of als spelleider via **Menu** op de telefoon. Na afloop staan de knoppen voor een nieuw potje op de tv en op de telefoon van de spelleider.

Loopt het beeld niet soepel? Het spel verlaagt de kwaliteit zelf. Je kunt het ook forceren met `?beeld=laag`, `?beeld=midden` of `?beeld=hoog` achter het adres.

## Online zetten

De kant-en-klare site staat in `docs/`. Zet in GitHub bij **Settings > Pages** de bron op `main` en de map op `/docs`.

## Ontwikkelen

- `npm install` en daarna `npm run dev` start het spel op http://localhost:8123
- `npm test` test de spelregels
- `node tools/speeltest.mjs` speelt een heel potje met een tv en vijf telefoons via een lokale berichtenserver
- `node tools/balans.mjs` speelt duizenden potjes en telt wie er wint
- `node tools/tvkijk.mjs` maakt foto's van het tv-scherm
- `node tools/portretten.mjs` maakt de afbeeldingen op de kaarten opnieuw
- `node tools/nachtplaten.mjs` maakt de beelden voor de nachtanimatie op de telefoon opnieuw (daarna `src/platen.json` en `img/nacht/` meenemen)
- `node tools/filmkijk.mjs` zet alle scènes van die nachtanimatie op één vel en meet of ze even helder zijn
- `node tools/strook.mjs <script>` maakt een strook van opeenvolgende beelden, om beweging op de tv te beoordelen

| Bestand | Wat |
|---|---|
| `src/engine.js` | spelregels, zonder scherm |
| `src/vragen.js` | de vraag van elke nacht |
| `src/notities.js` | wat je 's nachts ziet, als zin |
| `src/net.js` | versleutelde verbinding tussen tv en telefoons via openbare MQTT-servers |
| `src/telefoon.js`, `src/tv.js` | de twee schermen |
| `src/geluid.js` | muziek en geluiden, live gemaakt |
| `src/world/` | het dorp; `regie.js` bevat alle scènes |
