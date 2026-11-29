# MiniNet - démonstration reproductible (10-15 minutes)

Ce scénario montre les cinq fonctions demandées et leur correspondance avec
l'architecture. Les libellés de boutons sont ceux de l'application, en anglais.
Le [rapport](report/mininet-report.pdf), sa [source](report/mininet-report.md) et
la [traçabilité](architecture/traceability.md) servent de supports.

## Préparation avant l'oral

1. Démarrer Docker avec Compose v2 ou supérieur, en mode conteneurs Linux.
   Prévoir Internet pour la première construction et télécharger les dépendances
   avant l'oral. Aucun Node.js, PostgreSQL, fichier `.env` ou compte cloud n'est requis.
2. Depuis la racine du dépôt : `docker compose up --build`.
3. Attendre `app` et `db` en bonne santé; `initialize` se termine avec le code 0.
   Vérifier dans un autre terminal avec `docker compose ps --all`.
4. Ouvrir exactement `http://localhost:3000`. Préparer trois profils de navigateur
   indépendants (pas trois onglets partageant les mêmes cookies).
5. Connexions : `alice@mininet.example.test`, `bob@mininet.example.test`,
   `carol@mininet.example.test`. Mot de passe public commun : `MiniNet-demo-2026!`.
   Noms recherchables : `alice_demo`, `bob_demo`, `carol_demo`.

Alice et Bob sont amis dans le jeu initial; Carol n'a pas de contact initial.
Avant une répétition, retirer d'éventuels contacts ajoutés à Carol. Pour montrer
un ajout, supprimer d'abord Alice des amis de Bob puis la réajouter dans l'étape 3.
Ne pas réinitialiser une base de développement pour préparer la démo.

## Déroulé chronométré

| Temps | Action visible | Point architectural et preuve |
|---|---|---|
| 0:00-2:00 | Afficher le schéma et expliquer les six composants, leurs ports et les quatre familles de connecteurs | `docs/architecture/mininet.acme`; schéma `docs/architecture/diagrams/components.svg`. WebClient/PostgreSQL sont des frontières, pas deux composants métier supplémentaires |
| 2:00-3:30 | Créer un compte distinct via `/register`, puis se connecter; montrer la redirection vers `/feed` | EF-01 : RESTConnector, UserCall, RepoUser; `UserManager.register/authenticate/validateSession`; tests auth et scénario intégré |
| 3:30-5:00 | Dans Bob, `/friends`, rechercher `alice_demo`; si déjà amie, Remove, puis Search et Add friend. Dans Alice, Refresh friends | EF-05 : mutualité, FriendCall et RepoFriend; une paire canonique en base; `FriendManager.addFriend/removeFriend` |
| 5:00-7:00 | Dans Alice, `/feed`, publier un texte unique, une image `http://localhost:3000/icon.svg`, puis un lien `https://example.com`. Dans Bob, Refresh feed; dans Carol, Refresh feed | EF-02/03 : Bob voit les trois publications; Carol ne les voit pas. Les publications d'Alice n'apparaissent pas dans son propre fil. PostCall puis FriendLookupCall vers FriendManager, et RepoPost |
| 7:00-9:00 | Alice ouvre Messages, recherche `bob_demo`, clique Message et envoie un texte unique. Bob recherche `alice_demo`, ouvre, répond. Alice clique Refresh conversation | EF-04 : MessageCall et RepoMessage; identité issue de la session. Historique du plus ancien au plus récent, Load more messages si nécessaire; pas de temps réel |
| 9:00-10:00 | Dans Bob, retirer Alice; Refresh feed puis rouvrir la conversation avec Alice | Le fil perd les publications d'Alice; les messages privés restent accessibles. MessageService n'utilise pas FriendLookup |
| 10:00-11:00 | Montrer les tests qui refusent la lecture d'un identifiant de conversation deviné par Carol | `tests/e2e/messages.spec.ts` et `tests/integration/messages.test.ts`; HTTP 403 pour un tiers. Ne pas confondre connaître un identifiant et avoir un droit |
| 11:00-12:30 | Montrer un chemin exigence -> port/connecteur -> code -> test | Exemple EF-03 ci-dessous; matrice complète `docs/architecture/traceability.md` |
| 12:30-13:30 | Your account -> Log out, puis ouvrir `/messages`; montrer le retour à `/login` | Révocation de session côté serveur; cookie HttpOnly, pas de confiance dans un ID envoyé par le client |
| 13:30-15:00 | Expliquer Docker, migrations, données persistantes et limites; répondre aux questions | Rapport, README, tests de reprise et limites explicites |

## Un exemple précis de conformité à montrer dans l'éditeur

Pour EF-03 : ouvrir `app/api/feed/route.ts`, puis
`src/components/application-api/post-api.ts` (`requireIdentity`, `getFeed`), puis
`src/components/post-manager/post-manager.ts` (`getFeed`). Montrer que le constructeur
ne reçoit que `PostStorage` et `FriendLookup`, et que `getFriendIds` est projeté
dans `src/infrastructure/composition/container.ts`. Terminer par
`src/components/storage/prisma-storage.ts` et
`tests/integration/posts.test.ts` (tiers exclu, égalités de dates, retrait d'amitié).
Le schéma désigne les connecteurs; les appels typés et leurs attachements les réalisent.

## Reprise et commandes de vérification

Pour une reprise sans perte : `docker compose down`, puis
`docker compose up --build`. Sélectionner de nouveau le même correspondant pour
relire l'échange. La session reste valable jusqu'à expiration/révocation. Le seed
est idempotent et ne remplace pas les mots de passe; il rétablit les éléments du
jeu de démonstration manquants, notamment l'amitié initiale Alice/Bob. Le retrait
d'un contact de démonstration n'est donc pas une preuve de persistance du retrait
à travers une réinitialisation du seed; utiliser les comptes de test dédiés pour cela.

Pour diagnostiquer : `docker compose logs --tail 100 app initialize db`.
Ctrl+C arrête le lancement attaché. `docker compose down` conserve le volume.
Une installation locale Node/pnpm n'est utile que pour les vérifications développeur :
`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm check:boundaries`,
`pnpm test:integration`, `pnpm test:compose`, `pnpm build`.
Le test Compose exécute les parcours navigateur puis recrée ses propres conteneurs
et relit des messages réellement échangés. Les bases de test sont isolées.

## Réinitialisation destructive, uniquement si volontaire

`docker compose down --volumes` supprime définitivement la base du projet Compose
actuel. Puis `docker compose up --build` recrée le jeu initial. Ce n'est ni une
commande de démarrage normale ni une étape obligatoire de la démonstration.

## Limites à annoncer honnêtement

Pas de téléversement, notifications ou messagerie temps réel; images/liens par URL
HTTP(S), actualisation explicite des autres comptes. Contrôle des imports et tests
exécutés; aucune validation par un parseur ACME n'est revendiquée. Les diagrammes
Mermaid sont rendus et inspectés. Le test système porte sur Linux amd64 via Docker
Desktop Windows; ARM et les autres systèmes hôtes ne sont pas vérifiés.
