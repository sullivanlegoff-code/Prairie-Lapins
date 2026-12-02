# Benny Rampage : décor ou créatures, qu'est-ce qui fait perdre ?

Le propriétaire veut que le joueur perde nettement plus souvent à cause du **décor** (barrières, rochers, poutres, piliers, chariots, trous, fosses) que des **créatures** (dragonnets, coffres, braises, petits monstres volants). Ce fichier garde les mesures avant et après les changements de décor.

## Comment c'est mesuré

- Les règles comptent les coups reçus par cause (`hits.decor`, `hits.creature` dans `src/simulation/bennyRun.ts`) et la cause de la défaite (`endCause`). Une chute dans un trou, une fosse ou l’eau d’un gué est une défaite par le décor (sans coup compté). Les coups pris par la bulle et ceux du tutoriel ne comptent pas.
- Un joueur automatique imparfait (`tests/benny-run-bot.ts`) joue des parties sur des graines fixes (`1000 + i × 7919`), sans tutoriel, jusqu'à la défaite ou 5 minutes. Il ne voit que ce qui arrive dans les 1,1 s de course devant lui.
- Le test `tests/benny-run-balance.test.ts` imprime le rapport (200 parties depuis le 2 déc. 2026, 40 avant ; `RAMPAGE_MESURE=600` pour 600) et vérifie les cibles sur 200 parties.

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
- **route vide** : part de la route (après le départ calme : 55 m jusqu'au 1er déc. 2026, 150 m depuis) faite de tronçons de 25 m ou plus sans obstacle ni créature (les pots et les pièces ne comptent pas).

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

## Moins d'obstacles, rien de caché, des gués plus sûrs (2 déc. 2026, branche `feature/rampage-fins`)

Après son essai sur iPhone, le propriétaire trouve le jeu un peu trop dur : trop d'obstacles cachés derrière les barrières où il faut faire une roulade (surtout les trous et les pierres qui tombent), un peu trop d'obstacles en tout, l'eau des gués trop collée aux autres obstacles, et des bottes de foin trop petites, lancées de trop près.

Ce qui change dans les règles (`src/simulation/bennyRun.ts`, constantes de `BENNY_RUN`) :
- **Rien de caché derrière une poutre ou l'arche des ruines** : après chacune (la dernière d'un tunnel, `tunnelStep` = 5 m), rien qui puisse cogner Benny ou la faire tomber, dans toutes les voies, sur `hiddenMs` = 1 s de course à la vitesse qu'elle aura là, `hiddenMin` = 15 m au moins. Le pignon de la poutre est dessiné à 4,3 m de haut et la caméra est à environ 7,4 m de haut, 12 m derrière Benny : une chose à x m derrière la poutre apparaît quand Benny en est à environ 1,7 x − 12 m ; 15 m et 1 s de course laissent au moins 1 s pour la voir et réagir, de 11 à 30 m/s. Le grand steeple laisse cette place après ses poutres.
- **Les gués** : toujours une voie de pierres solide d'une berge à l'autre (le dernier gué de la rivière n'a plus d'eau à sauter entre deux pierres) ; rien qui puisse cogner Benny ou la faire tomber sur `fordClearMs` = 1 s de course (`fordClearMin` = 12 m au moins) avant et après l'eau.
- **Les bottes de foin** roulent dès que Benny est à `baleFrom` = 65 m (45 m avant, comme les boules) ; elles sont dessinées 30 % plus grosses (`BALE_GROW` = 1,3 dans `src/ui/bennyRunLook.ts`). Les règles n'ont pas de hauteur de botte : tout saut passe au-dessus, comme avant.
- **Moins d'obstacles** : écart entre deux motifs de 16,5 → 11 m (13 → 8,5 avant) ; moins de rangées de quilles (`skittles` 5 → 6,5 au lieu de 6,5 → 8) et moins de créatures dedans (`skittleFoe` = 45 % au lieu de 60 %, les autres sont des pots), moins de gués (7 → 8 au lieu de 9 → 10) et de rangées de piliers en ruine (5,5 → 6,5 au lieu de 6,5 → 7,5), une pierre qui tombe après une rangée de piliers une fois sur deux seulement (`ruinStone`), moins de slaloms de pots et de pots seuls. Les cinq moments de décor restent.
- **Autant de cœurs** : avec moins de motifs par kilomètre, un motif sur 34 (au lieu de 40) peut porter un cœur ; sur 150 routes lues sans jouer, 3,3 cœurs posés en cinq minutes (3,5 avant).

Mesure : les mêmes 200 graines et le même joueur automatique (mêmes `BOT_DEFAULTS`, joueur inchangé). « Avant » est l'état du commit e7564f2 (départ calme de 150 m), mesuré le 2 déc. 2026 avant toute modification.

| Mesure | Avant (e7564f2) | Après | Cible |
|---|---|---|---|
| Défaites par le décor | 102 (dont 51 chutes) | 127 (dont 60 chutes) | |
| Défaites par une créature | 98 | 73 | |
| Défaites par un lapin de l'île | 0 | 0 | |
| Encore en vie à 5 min | 0 | 0 | |
| Part des défaites dues au décor | 51 % | 64 % | au moins 55 % |
| Coups du décor / des créatures / des lapins | 224 / 300 / 0 | 252 / 271 / 3 | |
| Créatures par km | 13,3 | 9,6 | pas plus qu'avant |
| Obstacles de décor par km | 40,4 | 34,7 | |
| Obstacles et créatures par km | 53,7 | 44,3 (−17,5 %) | 15 à 22 % de moins |
| Route vide | 37 % | 44 % | au plus 45 % |
| Durée médiane | 64,8 s | 72,2 s (+11 %) | au moins 68 s |
| Distance médiane | 868 m | 1 005 m | |

Sur 600 graines (contrôle) : obstacles et créatures par km 53,3 → 44,6 (−16 %), route vide 38 → 45 %, part du décor 55 → 63 %, durée médiane 65,2 → 75,2 s. Sur les 40 premières graines seules, la durée médiane baisse (68 → 56 s) : 40 parties sont trop peu pour une médiane, c'est pourquoi le test de mesure joue désormais 200 parties et vérifie les cibles sur elles (`tests/benny-run-balance.test.ts`).

Grands moments atteints (200 parties) :

| Grand moment | Avant | Après |
|---|---|---|
| Pluie de pièces (`coinRain`) | 127 | 149 |
| La colline aux bottes (`hayHill`) | 10 | 19 |
| La rivière aux trois gués (`river`) | 13 | 22 |
| Les ruines (`ruins`) | 16 | 12 |
| Le pont qui s'effondre (`plankBridge`) | 13 | 14 |
| Le grand steeple (`steeple`) | 12 | 18 |
| Couloir de dragonnets (`corridor`) | 7 | 15 |
| Longue descente (`descent`) | 9 | 12 |
| Pont sur le vide (`bridge`) | 8 | 9 |

À savoir pour lire ces chiffres :
- **Le départ de 150 m** : les mesures par kilomètre (créatures, décor, route vide) ne comptent que la route après le départ calme (`calmLen` = 150 m, sans aucun obstacle exprès). La durée et la distance médianes, elles, comptent toute la partie, départ compris (environ 14 s et 150 m).
- **Les lapins de l'île** changent la course et sont dans la mesure : à partir d'environ 60 s de rythme, un lapin a un tronçon de route pour lui (rien que des pièces) ; Volant et Dadi aident Benny si elle passe à côté (le joueur automatique y va une fois sur deux), les plumes de Phoenix et les flammes de Feu peuvent la cogner (« lapin », compté à part, hors de la part du décor). Sur 200 parties : 3 coups de lapin, aucune défaite.
- **La route vide monte** (37 → 44 %) : la place laissée après les poutres et autour des gués est de la route vide par définition (un tronçon de 25 m ou plus sans obstacle ni créature), comme les tronçons des lapins de l'île.
- **Les chutes** : la moitié des défaites par le décor sont des chutes, surtout dans l'eau des gués. Le joueur automatique ne prévoit pas deux changements de voie d'avance : quand les pierres sont deux voies plus loin, il saute l'eau (et rate 8 % de ses gestes). Un joueur voit le gué de plus loin.
- **Vérification** : `tests/benny-run-fair.test.ts` lit 12 routes de 5 minutes (Benny ne pouvant rien prendre ni tomber), dont 4 avec un grand moment dès qu'il en rentre un, et vérifie qu'aucune chose dangereuse n'est rencontrée dans la place laissée après chaque poutre ou arche et autour de chaque gué, à la vitesse réelle de Benny à cet endroit.
