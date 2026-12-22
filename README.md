# Ma pile de livres

Suivi de lecture personnel : Next.js, Upstash Redis, Open Library.

## En local

```sh
npm install
cp .env.example .env.local   # renseigner APP_PASSWORD (8 caractères minimum) et SESSION_SECRET
npm run dev
```

Sans Redis, les données locales vont dans `.data/books.json` (ignoré par git).

## Sur Vercel

Aucune commande de build à saisir : Vercel reconnaît Next.js. Node.js 22.13 ou plus récent est requis.

1. Sur <https://vercel.com/new>, cliquer sur **Import** à côté du dépôt `booklist`.
2. Dans **Environment Variables**, ajouter les deux variables ci-dessous pour l'environnement **Production**, puis cliquer sur **Deploy**.
3. Dans **Storage**, créer une base **Upstash Redis** et la relier au projet. `KV_REST_API_URL` et `KV_REST_API_TOKEN` sont ajoutées automatiquement.
4. Dans **Deployments**, relancer un **Redeploy**.

| Variable | Rôle | Contrainte |
| --- | --- | --- |
| `APP_PASSWORD` | Mot de passe à taper pour ouvrir l'app | 8 caractères minimum, long et unique |
| `SESSION_SECRET` | Chiffre le cookie de connexion, jamais à taper dans l'app | 32 caractères minimum, généré avec `openssl rand -base64 32` |

Ne jamais écrire ces valeurs dans le code ni dans ce fichier.

La liste de `data/seed.json` est importée à la première ouverture. Ensuite, toutes les modifications sont enregistrées dans Redis.

## Dépannage

Toute variable ajoutée ou modifiée ne s'applique qu'après un **Redeploy**.

- **« L'accès n'est pas configuré »** : `APP_PASSWORD` ou `SESSION_SECRET` est absente, mal nommée, trop courte, ou non activée pour Production.
- **« Stockage non connecté »** : la base Upstash Redis n'est pas reliée au projet.
- **« Trop d'essais »** : attendre dix minutes avant de réessayer.

## À savoir

- Le livre du mois vient de `lib/picks.ts`, rempli jusqu'à décembre 2027. Ajouter une ligne par mois pour continuer.
- Changer `APP_PASSWORD` puis redéployer déconnecte tous les appareils.
- Sur téléphone, « Ajouter à l'écran d'accueil » installe l'app en plein écran.
