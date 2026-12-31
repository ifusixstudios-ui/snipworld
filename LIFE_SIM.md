# How the life sim fits together
All code is in index.html. World (roads, ponds, terrain) -> player (drive, person, needs) -> life layer (tour) -> map and multiplayer.
Snippets, petrol and needs live in `stat` and are saved on each device. They are virtual only, not shared or server-verified.

## Earn and spend
Earn: tour shift 25, café 30 (plus skill and hygiene bonus), delivery by distance, first visit 15, daily 50.
Spend: meal 12, museum 10, souvenir 30, petrol 1 per 2%, rent 20 per game day.

## Expand, one step at a time
1. New landmark: add a function to `builds` and a point to `spotsFor`; adjust the `i%6` tourist split.
2. New job or shop: call `action(label,x,z,fn)`.
3. New pond or road: add to `ponds` or `roads`, then check cabins and houses.
4. Next systems: NPC friendships, groceries, vehicle purchases.
