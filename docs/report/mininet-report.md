# MiniNet
## Architecture à composants et connecteurs

Projet ASA - Promotion ALMA M2 2025/2026

Rapport technique du prototype - 29 novembre 2026

### 1. Contexte et exigences

MiniNet est un petit réseau social conçu pour rendre visibles les responsabilités,
les interfaces et les interactions d'une architecture logicielle. Le sujet demande
un prototype minimal, une description architecturale et une correspondance explicite
entre architecture et code. La richesse de l'interface n'est pas l'objectif principal.

Cinq fonctions structurent le périmètre : EF-01 inscription et authentification;
EF-02 publications courtes sous forme de texte, image ou lien; EF-03 fil des contacts;
EF-04 échanges privés; EF-05 ajout et suppression d'amis. Le prototype fournit ces
fonctions par une interface web. Les tests vérifient aussi les refus d'accès et
l'exclusion des utilisateurs non concernés, au-delà des seuls cas de succès.

Le sujet impose des composants encapsulant leurs fonctions, des connecteurs qui
décrivent leurs interactions, un langage d'architecture et des diagrammes. Il cite
ACME comme exemple; notre choix est un modèle ACME accompagné de sources Mermaid.
Le dossier contient également le code, les migrations, les tests et les instructions
de reproduction. Le rapport distingue les exigences du sujet et les choix de l'équipe.

### Sources et portée

Le document de référence `Projet ASA 2026- MiniNet.pdf`, page 1, définit les cinq
fonctions et le modèle C&C; sa page 2 précise le rapport de 8-10 pages, le prototype
et la présentation de 10-15 minutes. Le cours `ASA-2.pdf`, page 2, explicite les
interfaces fournies et requises; la page 9 distingue modèle, structure et comportement.
Les deux originaux sont versionnés sans modification dans `docs/references/`.

Les six composants, l'amitié immédiate et mutuelle, le fil excluant ses propres
publications, les sessions opaques et Docker sont des décisions d'équipe. Le sujet
n'impose ni Next.js, ni PostgreSQL, ni microservices. Les recommandations, les bus
d'événements, les notifications et le stockage distribué restent hors périmètre.

<!-- page -->
# 2. Décomposition et interfaces

Le serveur est un monolithe modulaire. Un composant est une unité logique avec
des contrats fournis et requis; il ne correspond pas nécessairement à un processus
ou à un conteneur. Les composants React de présentation ne sont pas les composants
architecturaux. WebClient et PostgreSQL délimitent le système applicatif.

| Composant | Port fourni | Ports requis |
|---|---|---|
| ApplicationAPI | HttpRequests | UserOperations, PostOperations, FriendOperations, MessageOperations |
| UserManager | UserServices | StorageAccess |
| PostManager | PostServices | StorageAccess, FriendLookup |
| FriendManager | FriendServices, FriendLookup | StorageAccess |
| MessageService | MessageServices | StorageAccess |
| Storage | Repository | DatabaseAccess |

ApplicationAPI regroupe les Route Handlers HTTP et leurs façades applicatives.
Il décode les requêtes, obtient l'identité validée et traduit résultats/erreurs.
UserManager possède les comptes, les hachages, les sessions et la recherche publique.
PostManager valide les publications et construit le fil; FriendManager gère les
paires d'amis. MessageService autorise les échanges et lectures privées. Storage
traduit les contrats de domaine en opérations Prisma/PostgreSQL et transactions.

Les contrats TypeScript sont dans `src/architecture/ports/`. Les types partagés ne
dépendent ni de Next.js ni de Prisma. Chaque composant métier reçoit les seules
interfaces requises par injection. `composeApplication` assemble les implémentations
réelles; `auth-runtime.ts` constitue la configuration exécutable du serveur.

La seule dépendance métier transversale est PostManager vers FriendLookup. Ce port
ne fournit que `getFriendIds`; le constructeur ne reçoit pas le FriendManager entier.
MessageService n'en dépend pas. Les fonctions de profil modifiable et de suppression
de publication figurent uniquement comme extensions optionnelles de contrats:
elles ne sont ni implémentées dans les services ni exposées par des routes.

<!-- page -->
# 3. Configuration du système

![Configuration des six composants et des frontières](../architecture/diagrams/components.png)

Les flèches représentent les requêtes; les résultats et erreurs reviennent vers
l'appelant. Les noms correspondent exactement aux onze instances de connecteurs
du modèle ACME. Les helpers techniques de sécurité, les DTO et la composition
restent des éléments internes à l'implémentation, pas des composants métier ajoutés.

Quatre composants métier utilisent Storage par leurs dépôts. Le schéma ne permet
aucun accès direct du navigateur ou d'ApplicationAPI à PostgreSQL. Les pages protégées
passent par la façade pour valider leur session; les données sociales et leurs
mutations passent ensuite par HTTP. Aucun appel HTTP du serveur vers lui-même
n'est nécessaire pour imiter ce schéma logique.

Source éditable : `docs/architecture/README.md`, blocs Mermaid; exports synchronisés
dans `docs/architecture/diagrams/`. Les exports SVG permettent un agrandissement sans
perte de lisibilité. La topologie est également décrite par les attachements ACME.

<!-- page -->
# 4. Connecteurs, rôles et description ACME

Les connecteurs expriment des modes d'interaction; une classe vide par connecteur
ne fournirait aucune garantie. Les connecteurs de procédure et de dépôt sont
réalisés par des appels typés injectés. Une promesse attendue pour l'I/O conserve
une interaction requête/réponse; elle n'implique pas un bus d'événements.

| Famille | Instances | Rôles et attachements |
|---|---|---|
| RESTConnector | RESTConnector | client : WebClient.HttpClient; server : ApplicationAPI.HttpRequests |
| ProcedureCall | UserCall, PostCall, FriendCall, MessageCall, FriendLookupCall | caller : port requis; callee : port fourni |
| RepositoryAccess | RepoUser, RepoPost, RepoFriend, RepoMessage | client : StorageAccess métier; provider : Storage.Repository |
| DatabaseConnector | DatabaseConnector | client : Storage.DatabaseAccess; database : PostgreSQL.SQL |

Le modèle `docs/architecture/mininet.acme` contient huit éléments (six composants
et deux frontières), dix-neuf ports, onze connecteurs et vingt-deux attachements.
Un attachement lie un port à un rôle. Par exemple, le port requis
PostManager.FriendLookup est attaché à FriendLookupCall.caller; le port fourni
FriendManager.FriendLookup est attaché à FriendLookupCall.callee.

```
Connector FriendLookupCall = {
    Role caller;
    Role callee;
};
Attachments {
    PostManager.FriendLookup to FriendLookupCall.caller;
    FriendManager.FriendLookup to FriendLookupCall.callee;
};
```

Cet extrait illustre la relation; le fichier complet contient la configuration.
Les propriétés d'opérations documentent les contrats. Elles ne prouvent pas seules
leur compatibilité ni l'autorisation des appels. Les annotations distinguent les
opérations réalisées des extensions optionnelles non exposées. La source a été
revue par rapport à la grammaire publiée; aucun parseur ACME n'a été exécuté.
Les contrôles structurels, le typage et les tests ne remplacent pas cette validation.

<!-- page -->
# 5. Comportement : publier et consulter un fil

![Séquence de publication et validation de session](../architecture/diagrams/publish-sequence.png)

La séquence détaille EF-02. Le navigateur transmet un contenu et son cookie.
ApplicationAPI appelle UserServices.validateSession; UserManager résout le hachage
du jeton via Storage. Une session absente, expirée ou révoquée produit HTTP 401.
Sinon, un acteur validé est transmis à PostManager.createPost. La validation métier
précède l'écriture; Storage renvoie un objet de domaine et ApplicationAPI un DTO public.
Les retours vont toujours de l'appelé vers l'appelant.

Pour EF-03, PostManager.getFeed reconsulte FriendLookup à chaque page, puis demande
uniquement les auteurs admissibles à Storage. Le tri est décroissant par date et ID;
un curseur opaque est lié à l'ensemble des auteurs. Si l'amitié change, un ancien
curseur est refusé et le navigateur propose de recommencer le fil. L'absence de
contacts produit un fil vide, jamais un fil global. Les publications de l'acteur
lui-même sont exclues du fil de ses contacts.

<!-- page -->
# 6. Invariants métier et protection des données

### Identité et sessions

L'acteur provient exclusivement d'une session validée côté serveur. Les corps
stricts refusent les champs qui tentent de choisir l'auteur ou l'expéditeur.
Les mots de passe sont hachés par Argon2id. Le jeton aléatoire opaque reste dans
un cookie HttpOnly, SameSite=Lax et Secure en production; seul son SHA-256 est
persisté. La durée est bornée à sept jours et la déconnexion révoque la session.
Les lectures sociales revalident l'identité; aucun résultat d'authentification
n'est mis en cache pour contourner une révocation.

### Amitiés et publications

Une amitié est une paire non ordonnée, canonique et unique; une relation avec soi
est interdite. Les ajouts concurrents inversés aboutissent à une seule ligne.
La suppression est mutuelle et idempotente. La recherche publique est limitée
à vingt noms/pseudonymes et ne divulgue ni email, ni hachage, ni session.

Les textes et légendes sont bornés à 500 caractères. Une image ou un lien utilise
une référence HTTP(S) de 2 048 caractères au maximum, sans identifiants incorporés,
espaces ou contrôles. Le serveur ne télécharge pas ces références. React affiche
le texte comme texte; les liens externes utilisent noopener/noreferrer. Le fil
est borné à cinquante éléments par page et trié de façon stable en base.

### Conversations privées

Deux personnes distinctes déterminent une seule paire de conversation. La création
du premier message et de la conversation est atomique. Seuls les participants
peuvent lire l'historique; une conversation inexistante ou privée renvoie le même
refus. L'écriture sélectionne uniquement le couple acteur/destinataire, jamais un
expéditeur ou une conversation arbitraire. Les messages sont limités à 2 000
caractères, ordonnés du plus ancien au plus récent, avec pagination stable et
curseur lié à la conversation. Retirer un ami ne supprime ni la conversation ni
son accès. Les contraintes et déclencheurs PostgreSQL renforcent l'intégrité.

Les mutations exigent l'origine configurée et refusent les métadonnées cross-site.
Le lecteur JSON limite le corps à 16 Kio et contrôle son encodage. Les réponses
sociales sont no-store et les erreurs ne renvoient pas de détails SQL ou secrets.

<!-- page -->
# 7. Déploiement reproductible et choix techniques

Le déploiement comporte deux services durables, app et db, et une tâche courte
initialize. Après le contrôle de santé PostgreSQL, cette tâche applique les
migrations versionnées et le seed; son échec empêche le démarrage de l'application.
Un volume nommé conserve les données. L'application sert un build Next de production,
exécuté avec un utilisateur non privilégié et des dépendances de runtime tracées.

Le professeur installe et démarre Docker avec Compose, en mode Linux, puis exécute
depuis un dépôt propre `docker compose up --build`. La première construction
requiert Internet. Aucune installation de Node.js/PostgreSQL ni configuration `.env`
n'est requise. L'adresse est `http://localhost:3000`; seul ce port est publié sur
la boucle locale. Le serveur PostgreSQL reste dans le réseau privé Compose.

| Élément | Version effectivement utilisée |
|---|---|
| Next.js / React | 16.4.6 / 19.3.1 |
| TypeScript / pnpm | 5.9.3 / 12.15.0 |
| Prisma / PostgreSQL | 7.10.1 / 17.12 |
| Node du conteneur | 22.23.5 Bookworm slim |
| Zod / Vitest / Playwright | 4.6.7 / 5.1.2 / 1.65.1 |

Le manifeste et le lockfile fixent les dépendances; les images Node et PostgreSQL
sont également épinglées par digest. Le socle Debian/glibc convient au module natif
Argon2. Prisma reste encapsulé par Storage, tandis que Zod est une bibliothèque de
validation neutre. Le monolithe évite une orchestration réseau inutile entre petits
composants; l'injection et le contrôle des imports assurent leur séparation logique.

Les comptes de démonstration Alice, Bob et Carol utilisent le mot de passe public
MiniNet-demo-2026!. Le seed ne remplace pas les mots de passe existants; il recrée
les éléments du jeu initial manquants. `docker compose down` conserve les données.
`down --volumes` est une réinitialisation destructive, explicitement séparée du
démarrage normal. Les tests disposent de projets et volumes aléatoires vérifiés
avant suppression; ils ne réinitialisent jamais la base d'un développeur.

<!-- page -->
# 8. Traçabilité, tests et audit de conformité

| Exigence | Code métier et connecteurs | Preuves exécutables |
|---|---|---|
| EF-01 | user-manager.ts; UserCall, RepoUser | authentication.test.ts, auth.test.ts, auth.spec.ts |
| EF-02 | post-manager.ts; PostCall, RepoPost | posts.test.ts (unitaires/intégration), posts.spec.ts |
| EF-03 | PostManager + FriendLookup; FriendLookupCall, RepoFriend, RepoPost | posts.test.ts : tri/curseurs/isolement; posts.spec.ts |
| EF-04 | message-service.ts; MessageCall, RepoMessage | messages.test.ts (unitaires/intégration), messages.spec.ts |
| EF-05 | friend-manager.ts; FriendCall, RepoFriend et recherche via UserCall | friends.test.ts (unitaires/intégration), friends.spec.ts |

La matrice `docs/architecture/traceability.md` fournit les chemins complets,
ports fournis/requis et entrées HTTP. Le scénario `tests/e2e/submission.spec.ts`
relie les cinq exigences dans une même exécution navigateur : inscription,
connexion, amitié, publication, fil, échange privé, tiers refusé, retrait et déconnexion.
Les autres parcours isolent les erreurs, les limites et les invariants concurrents.

La vérification finale comprend lint, typage strict, formatage, tests unitaires,
intégration PostgreSQL réelle, contrôle des frontières, construction locale et
acceptation Docker depuis une source sans dépendances ni environnement local.
Les totaux et commandes effectifs sont consignés dans `docs/PROGRESS.md` et
`docs/architecture/validation.md`; ce rapport ne transforme pas une intention de test
en preuve. Le test Docker rejoue les parcours navigateur, répète l'initialisation,
recrée app/db et vérifie que les deux participants relisent les IDs et contenus
de leurs nouveaux messages. Il vérifie également session conservée et révocation.

L'audit inspecte les imports et la composition, pas seulement les répertoires.
Le contrôleur AST refuse les imports privés inter-composants, Prisma/Next dans le
métier et les dépendances serveur transitives depuis un client. Les requêtes
sociales passent bien par les façades. Le contrôle n'est toutefois ni un bac à sable,
ni une preuve mathématique de tout comportement d'une dépendance externe.

<!-- page -->
# 9. Décisions, limites et démonstration

La solution privilégie la lisibilité architecturale et la reproduction locale.
Les interfaces TypeScript rendent explicites les capacités requises; les dépôts
expriment des opérations de domaine plutôt que des échappatoires ORM génériques.
L'assemblage unique montre les attachements réels et permet des faux dépôts dans
les tests unitaires. PostgreSQL assure l'unicité concurrente et les transactions;
les décisions d'autorisation restent dans les composants métier responsables.

La description ACME et les diagrammes expriment la structure et les échanges;
le code et les tests donnent les preuves d'exécution. Les opérations optionnelles
des premiers brouillons sont identifiées comme telles. Les corrections importantes
sont FriendLookup vers FriendManager, les retours du diagramme de séquence vers
l'appelant, et ApplicationAPI défini comme handlers plus façade. Aucun bus ni
composant NotificationService n'est ajouté au seul motif d'un exemple du cours.

### Limites vérifiées et limites de vérification

L'interface requiert JavaScript pour les fonctions sociales. Les autres comptes
actualisent explicitement leurs données; il n'y a pas de temps réel. L'historique
commence aux messages anciens; il faut charger la suite. Les fichiers ne sont pas
téléversés; l'affichage d'une image dépend de son URL externe. L'édition du profil,
la suppression de posts et les notifications ne font pas partie de ce prototype.

Les diagrammes Mermaid ont été rendus et inspectés visuellement. Le modèle ACME
a été relu et contrôlé structurellement, sans exécution d'un parseur compatible :
aucune validation formelle de syntaxe ou de compatibilité d'interfaces n'est revendiquée.
L'exécution système testée utilise Linux amd64 via Docker Desktop Windows.
Les manifests multi-architectures n'équivalent pas à un essai sur ARM, macOS ou
un hôte Linux natif. Les comptes et secrets du Compose sont des valeurs publiques
de démonstration locale; un déploiement distant exigerait HTTPS et une configuration dédiée.

### Support de présentation et documents

`docs/demo.md` décrit un oral de 10-15 minutes avec trois sessions indépendantes,
les comptes semés, un ajout/retrait d'ami, trois publications, un échange privé
et le chemin exigence-port-connecteur-code-test du fil. Les instructions de
démarrage sont dans le README; les détails sont dans les guides d'architecture.
La source du présent rapport reste éditable; les scripts d'export et sources
Mermaid permettent de le régénérer. Les originaux du sujet et du cours sont conservés.
