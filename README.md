# MiniNet

MiniNet est un réseau social simple : les utilisateurs créent un compte, publient de courts messages, consultent les publications de leurs amis, gèrent leurs contacts et échangent des messages privés.

## Architecture

L’application est un **monolithe modulaire** : les composants sont séparés par responsabilités, mais tournent ensemble dans une seule application.

```mermaid
flowchart LR
    Web[Client web] -->|HTTP| API[ApplicationAPI<br/>routes et facade]
    API -->|appels internes| User[UserManager]
    API -->|appels internes| Post[PostManager]
    API -->|appels internes| Friend[FriendManager]
    API -->|appels internes| Message[MessageService]
    Post -->|FriendLookup| Friend
    User -->|repositories| Storage[Storage]
    Post -->|repositories| Storage
    Friend -->|repositories| Storage
    Message -->|repositories| Storage
    Storage -->|Prisma et SQL| DB[(PostgreSQL)]
```

- **ApplicationAPI** reçoit les requêtes HTTP, vérifie la session, appelle les services et prépare les réponses.
- **UserManager** gère les comptes et les sessions. **FriendManager** gère les amitiés mutuelles. **PostManager** gère les publications et le fil réservé aux amis. **MessageService** gère les conversations privées.
- Les composants métier accèdent aux données via les interfaces de dépôt de **Storage**. Storage encapsule Prisma et PostgreSQL. Pour construire le fil d’actualité, PostManager demande uniquement la liste des amis à FriendManager (`FriendLookup`).
- Le navigateur communique avec l’application en HTTP; les appels entre composants côté serveur sont typés et internes à l’application.

## Lancer avec Docker

Prérequis : Docker avec Compose v2 et une connexion Internet au premier lancement. À la racine du projet :

```sh
docker compose up --build
```

Ouvrir [http://localhost:3000](http://localhost:3000). Les migrations et les données de démonstration sont préparées au démarrage. Pour arrêter, faire `Ctrl+C`. Les comptes de démonstration sont `alice@mininet.example.test`, `bob@mininet.example.test` ou `carol@mininet.example.test`, mot de passe `MiniNet-demo-2026!`.

## Lancer sans Docker

Prérequis : Node.js 22 et PostgreSQL installé et démarré localement. Depuis la racine du projet :

```powershell
Copy-Item .env.example .env
npm install --global pnpm@12.15.0
pnpm install --frozen-lockfile
pnpm db:generate
pnpm db:up
pnpm db:deploy
pnpm db:seed
pnpm dev
```

`pnpm db:up` démarre PostgreSQL via Docker Compose. Si tu ne veux utiliser aucun composant Docker, démarre PostgreSQL installé sur ta machine et configure `DATABASE_URL` dans `.env` avec ses paramètres de connexion, puis exécute les commandes à partir de `pnpm db:deploy`. Ouvrir [http://localhost:3000](http://localhost:3000). Arrêter le serveur avec `Ctrl+C`; `pnpm db:down` arrête la base lancée par Compose.
