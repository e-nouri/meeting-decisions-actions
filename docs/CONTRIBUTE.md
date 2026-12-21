# Règles de contribution

Ces règles valent pour tout le monde, agents de code compris.

## Commits

Format : `type: description courte`

| Type | Usage |
| --- | --- |
| `feat:` | nouvelle fonctionnalité |
| `fix:` | correction de bug |
| `doc:` | documentation |
| `test:` | ajout ou modification de tests |
| `refactor:` | changement de code sans effet sur le comportement |
| `chore:` | configuration, dépendances, outillage |

- Un commit = un changement cohérent. Commiter petit et souvent.
- Garder l’historique réel : pas de squash, pas de réécriture des commits.

## Périmètre

- Préférer une tranche étroite et finie à un ensemble large et fragile.
- Le `README.md` doit permettre de lancer l’application en une commande. Le vérifier à chaque changement qui touche au démarrage.

## Données

- Les données de l’exercice sont synthétiques, mais le code doit les traiter comme de vraies données personnelles.
- Noter dans `DECISIONS.md` tout choix d’envoyer ces données à un service externe.
- Ne jamais commiter de secret (clé d’API, `.env`).

## Agents de code

- Les consignes et garde-fous donnés aux agents sont versionnés dans le dépôt.
- Relire et tester le code produit par un agent avant de le commiter.
- Quand un agent se trompe, noter tout de suite l’erreur et comment elle a été vue dans `AI_USAGE.md`.

## Documents à tenir à jour

| Fichier | Contenu | Longueur |
| --- | --- | --- |
| `DECISIONS.md` | les décisions qui ont compté, et pourquoi | une page au plus |
| `AI_USAGE.md` | outils, délégation, garde-fous, erreur d’un agent | une demi-page |
| `NEXT.md` | la prochaine chose à livrer, et pourquoi | une demi-page ou du code |
