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

### Prérequis

- Node.js 22
- PostgreSQL installé et démarré localement
- pnpm 12.15.0

### Windows (PowerShell)

Depuis la racine du projet, exécuter :

```powershell
Copy-Item .env.example .env
npm install --global pnpm@12.15.0
pnpm install --frozen-lockfile
pnpm db:generate
```

Initialiser le rôle et la base de données PostgreSQL :

```powershell
.\scripts\setup-db.ps1
```

Le script demande le mot de passe de l'utilisateur administrateur PostgreSQL (`postgres`), défini lors de l'installation de PostgreSQL.

### Linux (Bash)

Depuis la racine du projet, exécuter :

```bash
cp .env.example .env
npm install --global pnpm@12.15.0
pnpm install --frozen-lockfile
pnpm db:generate
```

Initialiser le rôle et la base de données PostgreSQL :

```bash
chmod +x scripts/setup-db.sh
./scripts/setup-db.sh
```

Le script utilise `sudo` pour exécuter les commandes PostgreSQL avec le compte système `postgres`. Le mot de passe administrateur peut être demandé par `sudo`, selon la configuration du système.

### Initialisation et démarrage

Sur Windows comme sur Linux, depuis la racine du projet :

```bash
pnpm db:deploy
pnpm db:seed
pnpm dev
```

L'application est accessible à l'adresse suivante : http://localhost:3000

Arrêter le serveur avec `Ctrl+C`.

### Configuration de la base de données

Le fichier `.env.example` fournit les paramètres par défaut pour le développement local :

```env
DATABASE_URL="postgresql://mininet:mininet@localhost:5432/mininet?schema=public"
APP_ORIGIN="http://localhost:3000"
POSTGRES_USER=mininet
POSTGRES_PASSWORD=mininet
POSTGRES_DB=mininet
POSTGRES_PORT=5432
```

Les scripts `setup-db.ps1` et `setup-db.sh` créent le rôle PostgreSQL `mininet` et la base de données `mininet` avec les identifiants correspondants.

Le mot de passe administrateur PostgreSQL (`postgres`) est uniquement utilisé pour l'initialisation. Il n'est ni stocké dans `.env`, ni utilisé par l'application.



