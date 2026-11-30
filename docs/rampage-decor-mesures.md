# Benny Rampage : décor ou créatures, qu'est-ce qui fait perdre ?

Le propriétaire veut que le joueur perde nettement plus souvent à cause du **décor** (barrières, rochers, poutres, piliers, chariots, trous, fosses) que des **créatures** (dragonnets, coffres, braises, petits monstres volants). Ce fichier garde les mesures avant et après les changements de décor.

## Comment c'est mesuré

- Les règles comptent les coups reçus par cause (`hits.decor`, `hits.creature` dans `src/simulation/bennyRun.ts`) et la cause de la défaite (`endCause`). Une chute dans un trou ou une fosse est une défaite par le décor (sans coup compté). Les coups pris par la bulle et ceux du tutoriel ne comptent pas.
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

## Après

(À remplir après les changements de décor.)
