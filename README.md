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

1. Importer le dépôt dans Vercel (Node.js 22.13 ou plus récent).
2. Dans **Storage**, ajouter **Upstash Redis** et le relier au projet. Les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` sont créées automatiquement.
3. Dans **Settings > Environment Variables**, ajouter `APP_PASSWORD` (long et unique) et `SESSION_SECRET` (`openssl rand -base64 32`).
4. Déployer. La liste de `data/seed.json` est importée à la première ouverture.

Changer `APP_PASSWORD` puis redéployer déconnecte tous les appareils.
Sur téléphone, « Ajouter à l'écran d'accueil » installe l'app en plein écran.
