# Benny Rampage : décor ou créatures, qu'est-ce qui fait perdre ?

Le propriétaire veut que le joueur perde nettement plus souvent à cause du **décor** (barrières, rochers, poutres, piliers, chariots, trous, fosses) que des **créatures** (dragonnets, coffres, braises, petits monstres volants). Ce fichier garde les mesures avant et après les changements de décor.

## Comment c'est mesuré

- Les règles comptent les coups reçus par cause (`hits.decor`, `hits.creature` dans `src/simulation/bennyRun.ts`) et la cause de la défaite (`endCause`). Une chute dans un trou, une fosse ou l’eau d’un gué est une défaite par le décor (sans coup compté). Les coups pris par la bulle et ceux du tutoriel ne comptent pas.
- Un joueur automatique imparfait (`tests/benny-run-bot.ts`) joue des parties sur des graines fixes (`1000 + i × 7919`), sans tutoriel, jusqu'à la défaite ou 5 minutes. Il ne voit que ce qui arrive dans les 1,1 s de course devant lui.
- Le test `tests/benny-run-balance.test.ts` imprime le rapport (40 parties ; `RAMPAGE_MESURE=200` pour 200).

Paramètres du joueur automatique (`BOT_DEFAULTS`) :

| Paramètre | Valeur |
|---|---|
| Vue devant lui | 1,1 s de course |
| Temps de réaction | 250 ms ± 80 (écart type), au moins 120 ms |
| Geste raté | 8 % des obstacles et créatures : la moitié oubliés, l'autre moitié 300 ms trop tard |
| Créature frappée | 85 % (sinon il la laisse passer) |
| Écart minimal entre deux gestes | 90 ms |

Il saute les barrières et les trous courts, roule sous les poutres et dans les créatures de sa voie, change de voie devant un pilier, un chariot ou une fosse, monte sur un mur devant une rangée de trois piliers ou un long trou, et ramasse ce qui est sur son chemin sans le chercher. Sans geste raté et en frappant toutes les créatures, il finit la moitié des parties vivant à 5 minutes (essai sur 40 graines) : c'est donc surtout son imprécision voulue qui le fait perdre.

Lecture du tableau :
- **obstacles de décor par km** : une rangée du même obstacle en travers de la route compte pour un ; un trou ou une fosse pour un (les deux fosses du pont aussi) ;
- **créatures par km** : chaque créature compte ;
- **route vide** : part de la route (après le départ calme de 55 m) faite de tronçons de 25 m ou plus sans obstacle ni créature (les pots et les pièces ne comptent pas).

## Avant (30 nov. 2026, commit cdf5683)

200 parties.

| Mesure | Valeur |
|---|---|
| Défaites par le décor | 47 (dont 8 chutes) |
| Défaites par une créature | 153 |
| Encore en vie à 5 min | 0 |
| Part des défaites dues au décor | 24 % |
| Coups du décor / des créatures | 158 / 470 |
| Créatures par km | 13 |
| Obstacles de décor par km | 19,6 |
| Route vide | 72 % |
| Durée médiane | 75,9 s |
| Distance médiane | 1 141 m |

Aujourd'hui, trois défaites sur quatre viennent des créatures, et presque trois quarts de la route sont des tronçons vides.

## Après (1er déc. 2026, branche `feature/rampage-decor-terrain`, non commité au moment de la mesure)

200 parties, mêmes graines et même joueur automatique (mêmes `BOT_DEFAULTS`). Il voit les nouveautés comme un joueur raisonnable : une botte de foin comme une boule qui roule (il la saute ou s'écarte), l'eau d'un gué comme une fosse dans chaque voie sans pierres (il va sur les pierres, sinon il saute), l'eau entre deux pierres comme un trou à sauter. Les bottes comptent comme les autres obstacles (une rangée pour un), un gué pour un.

| Mesure | Avant | Après | Cible |
|---|---|---|---|
| Défaites par le décor | 47 (dont 8 chutes) | 128 (dont 67 chutes) | |
| Défaites par une créature | 153 | 72 | |
| Encore en vie à 5 min | 0 | 0 | |
| Part des défaites dues au décor | 24 % | 64 % | au moins 60 % |
| Coups du décor / des créatures | 158 / 470 | 240 / 281 | |
| Créatures par km | 13 | 12,5 | 13 ± 5 % (12,35 à 13,65) |
| Obstacles de décor par km | 19,6 | 39,6 | |
| Route vide | 72 % | 36 % | au plus 36 % |
| Durée médiane | 75,9 s | 57,8 s (−24 %) | au moins 56,9 s |
| Distance médiane | 1 141 m | 807 m | |

Les quatre cibles sont tenues, mais de justesse pour la route vide, les créatures et la durée : avec ce joueur automatique, chaque créature reste aussi dangereuse qu'avant (il en laisse passer 15 % exprès), donc faire perdre davantage par le décor sans enlever de créatures raccourcit forcément les parties. Sur 600 graines (essai de réglage), la même famille de réglages donne de 0,60 à 0,66 de défaites par le décor et de 58 à 61 s de durée médiane.

Grands moments atteints dans les 200 parties (le premier de chaque partie est toujours la pluie de pièces ; ensuite deux sur trois sont tirés parmi les moments de décor) :

| Grand moment | Fois |
|---|---|
| Pluie de pièces (`coinRain`, toujours le premier) | 130 |
| La colline aux bottes (`hayHill`) | 11 |
| La rivière aux trois gués (`river`) | 11 |
| Les ruines (`ruins`) | 15 |
| Le pont qui s'effondre (`plankBridge`) | 17 |
| Le grand steeple (`steeple`) | 11 |
| Couloir de dragonnets (`corridor`) | 13 |
| Longue descente (`descent`) | 17 |
| Pont sur le vide (`bridge`) | 5 |

Les cinq moments de décor sortent 65 fois, les trois anciens tirés 35 fois. Peu de parties atteignent un deuxième moment (le premier arrive vers 35 s de course, le suivant 30 à 45 s plus tard, et la durée médiane est de 58 s).

Ce qui a changé pour y arriver (`src/simulation/bennyRun.ts`) :
- nouveaux motifs de prairie : `bales` (1 à 3 bottes qui dévalent), `ford` (un gué), `ruinRow` (piliers de ruine avec un passage, puis une pierre qui tombe) ;
- les motifs vides `coins` et `breather` portent toujours un piège de décor dans une autre voie (botte, pilier en ruine ou barrière) ; `coins`, `breather`, `pots`, `slalom` et `stairs` pèsent moins ;
- les dalles qui cèdent (`crumble`) pèsent plus ; parmi les créatures, les rangées derrière un pot (`skittles`) et les petits monstres volants pèsent plus, les zigzags (`gauntlet`) moins ; la grande salle à cinq voies et son mur du milieu gardent leur part ;
- l'écart entre deux motifs passe de 16 → 10 m à 13 → 8,5 m, pour garder autant de créatures par km avec les nouveaux pièges.
