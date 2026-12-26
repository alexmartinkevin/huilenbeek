# Nacht over Huilenbeek

Een weerwolvenspel voor 4 tot 16 spelers. Iedereen speelt op zijn eigen telefoon en de tv toont een levend 3D-dorp waarin alles gebeurt.

## Spelen

1. Open de pagina op de tv, of op een laptop die aan de tv hangt, en kies **Dit is de tv**.
2. Iedereen scant de QR-code met zijn telefoon.
3. De eerste speler is spelleider: die kiest de rollen en start het spel.

Niemand hoeft zijn ogen dicht te doen. 's Nachts krijgt iedereen een vraag op zijn telefoon, ook spelers zonder gave. Zo valt niemand op. De tv laat 's nachts alleen vaste plekken in het dorp zien, nooit het huis van een speler.

### De nacht

Iedereen kiest elke nacht waar hij heen gaat: een geheim klusje, bij iemand langs, of thuisblijven. De sterrenkijker loopt naar de toren en de lantaarnwachter naar het huis dat hij bewaakt. Van de wolven sluipt er één naar de prooi. Wie elkaar tegenkomt, leest dat in zijn notities. Bij een huis zie je hooguit een schim: een van drie namen. Na elke twee klusjes krijg je een tip, en een wolf een smoes. Geliefden kiezen samen in welk huis ze slapen; het andere huis staat dan leeg.

Computerspelers vertellen overdag op de tv wat ze zagen. Wolven liegen daarbij.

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
| `src/notities.js` | klusjes, plekken en wat je 's nachts ziet |
| `src/net.js` | versleutelde verbinding tussen tv en telefoons via openbare MQTT-servers |
| `src/telefoon.js`, `src/tv.js` | de twee schermen |
| `src/geluid.js` | muziek en geluiden, live gemaakt |
| `src/world/` | het dorp; `regie.js` bevat alle scènes |
