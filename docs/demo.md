# MiniNet - demonstration (10 a 15 minutes)

Le but est de presenter une architecture a composants et connecteurs, puis un
prototype minimal qui la met en pratique. La clarte architecturale prime sur la
richesse fonctionnelle.

## Preparation

1. Installer Docker avec Compose v2 et prevoir Internet au premier lancement.
2. A la racine, lancer `docker compose up --build`.
3. Ouvrir `http://localhost:3000`. Comptes de demonstration :
   `alice@mininet.example.test`, `bob@mininet.example.test` ou
   `carol@mininet.example.test`; mot de passe commun `MiniNet-demo-2026!`.
4. Utiliser des profils de navigateur separes pour montrer plusieurs utilisateurs.

## Parcours propose

| Temps | Demonstration | Lien avec l'architecture |
|---|---|---|
| 0-3 min | Presenter le diagramme puis creer un compte et se connecter | Client web, RESTConnector, ApplicationAPI et UserManager |
| 3-5 min | Rechercher un utilisateur, ajouter puis retirer un ami | FriendManager et acces a Storage |
| 5-7 min | Publier un texte, une image par URL et un lien; consulter le fil d'un ami | PostManager, FriendLookup vers FriendManager et fil limite aux amis |
| 7-10 min | Envoyer des messages entre deux comptes | MessageService et conversation privee dans Storage |
| 10-13 min | Suivre le code d'un parcours: `app/api/feed/route.ts`, `src/components/application-api/post-api.ts`, `src/components/post-manager/post-manager.ts`, puis Storage | Suivre une requete de l'interface jusqu'a PostgreSQL |
| 13-15 min | Expliquer les choix techniques et les limites | Monolithe modulaire, connecteurs, execution locale et limites du prototype |

## Fin et limites

`Ctrl+C` arrete les services. `docker compose down` arrete les conteneurs et conserve
les donnees. `docker compose down --volumes` supprime les donnees du projet Compose;
c'est une reinitialisation destructive, a faire uniquement volontairement.

Les images et liens sont des references HTTP(S); le prototype n'inclut ni televersement,
ni notifications, ni messagerie en temps reel. Les suites de tests automatisees ont ete
retirees du depot a la demande de l'equipe. Le parseur ACME n'a pas ete execute.
