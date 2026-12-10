<div align="center">

<img src="docs/logo.svg" width="96" height="96" alt="Claude Uploads Cleaner logo">

# Claude Uploads Cleaner

**Savez-vous combien de fichiers vous avez envoyés à Claude ?**
Claude Uploads Cleaner trouve ceux qui servent encore et supprime seulement ceux dont plus personne n'a besoin.

[English](README.md) · Français · [Español](README.es.md) · [中文](README.zh.md) · [العربية](README.ar.md)

<img src="docs/visuals/demo-fr.gif" width="420" alt="Claude Uploads Cleaner demo">

> ⚠️ **Projet indépendant et non officiel.** Il n'est ni affilié à Anthropic, ni approuvé, ni soutenu par Anthropic. « Claude » est une marque d'Anthropic, utilisée ici uniquement pour dire avec quel service l'outil fonctionne.

</div>

---

Chaque PDF, capture d'écran, CV ou photo que vous glissez dans une conversation Claude reste dans votre compte, dans **Paramètres → Confidentialité → Fichiers importés**. Au bout de quelques mois, ça peut faire des centaines, voire des milliers de fichiers. claude.ai propose un bouton de suppression par fichier, une confirmation à chaque fois, et pas de « tout sélectionner ».

**Claude Uploads Cleaner** fait ce ménage à votre place, avec précaution. Il existe en extension de navigateur, en marque-page et en skill pour Claude Code :

1. **Analyser** : il liste vos fichiers importés, demande à chacun de vos projets et chats lesquels lui servent encore, et vous montre le résultat. *Rien n'est supprimé.*
2. **Nettoyer** : une fois que vous avez vérifié les listes et dit oui, il supprime seulement les fichiers que tout le monde a déclarés inutiles.

> **La règle d'or : au moindre doute, on garde.** Un fichier n'est supprimé que si la conversation qui l'a reçu a clairement dit qu'elle n'en avait plus besoin, ou si vous l'avez décidé vous-même.

<p align="center">
  <img src="docs/images/analysis-fr.png" alt="Rapport d'analyse : fichiers à supprimer, en doute, gardés" width="860">
  <br><em>Le rapport d'analyse (données fictives). Vous décidez du sort de chaque fichier « en doute ».</em>
</p>

## Ce qu'il fait

| | |
|---|---|
| 🔍 **Analyser, puis nettoyer** | Comme un nettoyeur de disque : rien n'est supprimé avant que vous ayez vu les listes et dit oui. |
| 💬 **Interroge vos chats et projets** | Chaque projet et chaque conversation, y compris les nouveaux, est interrogé sur les fichiers qui lui servent encore. Les chats sans fichier sont seulement lus, jamais interrogés. |
| ❓ **Liste « en doute »** | Réponses floues, noms de fichiers techniques, absence de réponse… tout va dans une liste que vous vérifiez avant qu'il se passe quoi que ce soit. |
| 🔒 **Protections au choix** | Des projets à ne jamais toucher, des mots protégés dans les noms de fichiers (un client, un employeur…) et un âge minimum (par ex. ne jamais toucher aux fichiers des 30 derniers jours). |
| 👯 **Doublons** | Les copies identiques sont signalées. La plus récente est toujours gardée ; les copies en trop ne sont supprimées que si vous êtes d'accord. |
| ⏯️ **Reprise après coupure** | La progression est enregistrée à chaque étape. Si la page plante ou si la connexion saute, il reprend là où il s'était arrêté. |
| 🧠 **Mémoire des réponses** | Un chat qui a déjà répondu n'est pas réinterrogé, sauf si vous y avez écrit depuis. Ça économise du temps et du quota. |
| ⏱️ **Estimation avant de démarrer** | Avant tout travail long, il vous dit combien de chats il va consulter, combien de temps ça prendra environ, et qu'interroger un chat consomme un peu de votre quota. |
| 🛠️ **Mode réparation** | Il vérifie la structure de la page à chaque lancement. Si claude.ai change, il s'arrête, propose une correction, la teste sans rien supprimer et vous demande votre accord avant de l'utiliser. Vous pouvez envoyer la correction ici pour que tout le monde en profite. |
| 📄 **Rapports** | Trois listes (supprimés / en doute / pas touchés) en page HTML et en fichier CSV pour Excel, avec la raison pour chaque fichier. |

<p align="center">
  <img src="docs/images/result-fr.png" alt="Rapport de nettoyage" width="860">
  <br><em>Le rapport final : ce qui a été supprimé, ce qui a été gardé et pourquoi (données fictives).</em>
</p>

## Trois façons de l'utiliser

| | Pour qui | Ce qu'il faut |
|---|---|---|
| 🧩 **L'extension** (conseillé) | tout le monde, plan gratuit compris | Chrome, Edge ou Brave sur ordinateur |
| 🔖 **Le marque-page** | tout le monde, y compris Firefox | n'importe quel navigateur d'ordinateur |
| 🤖 **Le skill** | plans payants avec Claude Code | Claude Code et un navigateur que Claude peut piloter |

L'extension et le marque-page ouvrent le même petit panneau sur claude.ai, qui vous guide en 4 étapes : **Lire** (gratuit, rien n'est envoyé), **Demander** (facultatif, consomme un peu de quota), **Analyser** (ne supprime rien, avec un rapport) et **Nettoyer** (seulement après votre confirmation). Le panneau est disponible en français, anglais, espagnol, chinois et arabe. Avec le skill, c'est Claude qui fait tout, répond à vos questions et s'adapte si claude.ai change.

**Vous utilisez l'app Claude sur ordinateur ?** Lancez l'outil dans votre navigateur : l'app et claude.ai partagent le même compte et les mêmes fichiers importés, donc nettoyer depuis le navigateur nettoie aussi l'app. L'app elle-même ne peut pas faire tourner d'extension ni de marque-page.

## Installer l'extension (tutoriel)

L'extension n'est pas sur le Chrome Web Store : elle se télécharge ici, sur GitHub. L'installation prend deux minutes.

1. **Téléchargez** le fichier [`uploads-cleaner-extension.zip`](https://0lympedegouges.github.io/Claude-uploads-cleaner/uploads-cleaner-extension.zip) (ou depuis la [page d'installation](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html)).
2. **Décompressez-le** (clic droit → *Extraire tout…* sous Windows, double-clic sur Mac). Vous obtenez un dossier `uploads-cleaner-extension`. Rangez-le dans un endroit où il restera, par exemple *Documents* : si vous le supprimez, l'extension disparaît.
3. **Ouvrez la page des extensions** : tapez `chrome://extensions` dans la barre d'adresse (`edge://extensions` dans Edge, `brave://extensions` dans Brave).
4. **Activez le « Mode développeur »** avec l'interrupteur en haut à droite (dans Edge, en bas à gauche).
5. Cliquez sur **« Charger l'extension non empaquetée »** et choisissez le dossier `uploads-cleaner-extension`.
6. **Épinglez l'icône** : cliquez sur la pièce de puzzle 🧩 à droite de la barre d'adresse, puis sur l'épingle à côté de *Claude Uploads Cleaner*.
7. Allez sur **claude.ai**, connectez-vous, puis cliquez sur l'icône <img src="docs/logo.svg" width="16" height="16" alt="" align="absmiddle">. Une fenêtre claude.ai à part s'ouvre avec le panneau dedans : poussez-la dans un coin et laissez-la à l'écran pendant qu'elle travaille (voir *Pourquoi une fenêtre à part ?* plus bas).

**Bon à savoir.** L'extension ne fonctionne que sur claude.ai, et seulement quand vous cliquez sur son icône. Elle ouvre alors claude.ai dans une fenêtre à part qui fait le travail : poussez-la dans un coin et continuez à utiliser votre navigateur (évitez juste de la réduire). Si vous la fermez ou si la page se recharge, le clic suivant reprend la lecture là où elle s'était arrêtée. Elle ne lit aucun autre site et ne tourne pas en arrière-plan. Chrome peut afficher au démarrage un rappel sur les extensions en mode développeur : c'est normal pour une extension installée hors du Chrome Web Store, cliquez simplement sur la croix. **Pour mettre à jour**, téléchargez le nouveau zip, remplacez le contenu du dossier, puis cliquez sur ↻ sous l'extension dans `chrome://extensions`. **Pour la retirer**, cliquez sur *Supprimer* sous l'extension.

**Pourquoi une fenêtre à part ?** Claude Uploads Cleaner n'a pas de serveur et ne demande jamais votre mot de passe : il travaille dans claude.ai, dans votre propre navigateur. Or les navigateurs mettent en veille les onglets cachés et les fenêtres réduites, ce qui compte à deux moments. **La lecture** (étape 1) ouvre vos projets et conversations un par un, comme vous le feriez, et une page en veille arrête de les charger : laissez la fenêtre à l'écran pendant la lecture (petite, dans un coin ou en partie recouverte, ça va ; réduite, non). C'est pour ça que l'extension ouvre sa propre fenêtre : vous continuez à naviguer dans votre fenêtre principale pendant ce temps. **Le nettoyage** (étape 4) supprime le premier fichier en cliquant, comme vous le feriez : gardez la fenêtre visible quelques secondes. Quand le panneau affiche *Mode rapide*, il envoie la même demande que claude.ai quand vous supprimez un fichier, et vous pouvez réduire la fenêtre : la suite continue, et plus vite. Si vous fermez la fenêtre, tout s'arrête ; le clic suivant reprend là où c'en était. Tout faire fenêtre fermée demanderait un serveur qui garde vos identifiants claude.ai, ou de passer aussi la lecture par les demandes internes de claude.ai, qu'Anthropic ne publie pas et peut changer à tout moment : nous avons choisi de ne pas le faire. Avec le marque-page, le panneau s'ouvre dans l'onglet claude.ai où vous êtes : gardez cet onglet au premier plan pendant la lecture.

## Le marque-page

Ouvrez la [page d'installation](https://0lympedegouges.github.io/Claude-uploads-cleaner/install.html), affichez votre barre de favoris (<kbd>Ctrl</kbd>+<kbd>Maj</kbd>+<kbd>B</kbd>, ou <kbd>⌘</kbd>+<kbd>Maj</kbd>+<kbd>B</kbd> sur Mac) et glissez-y le bouton **🧹 Claude Uploads Cleaner**. Ensuite, cliquez dessus sur claude.ai. Rien à installer, et ça marche aussi dans Firefox.

## Le skill pour Claude Code

Il vous faut :

- **Claude Code**, dans l'[app de bureau Claude](https://claude.ai/download) (onglet *Code*) ou dans un terminal ;
- **un navigateur que Claude peut utiliser, connecté à claude.ai** : le **navigateur intégré** de l'app de bureau Claude (rien à installer) ou **Claude in Chrome**.

C'est vous qui vous connectez. Uploads Cleaner ne tape jamais de mot de passe.

**Installation en plugin (le plus simple).** Dans Claude Code, tapez :

```
/plugin marketplace add 0lympedegouges/Claude-uploads-cleaner
/plugin install uploads-cleaner@uploads-cleaner
```

**Installation à la main.** Téléchargez ce dépôt (bouton vert **Code** → **Download ZIP**), décompressez-le et copiez le dossier `skills/uploads-cleaner` dans :

- Windows : `C:\Users\<vous>\.claude\skills\uploads-cleaner`
- macOS / Linux : `~/.claude/skills/uploads-cleaner`

Redémarrez Claude.

## Utiliser le skill

Dites-le simplement à Claude :

> **uploads cleaner**, ou « nettoie mes fichiers importés », « analyse mes fichiers Claude »

La première fois, il vous pose trois questions simples (projets à protéger, mots protégés, âge minimum). Ensuite, il lance l'analyse, ouvre le rapport et attend votre décision.

Vous pouvez le réorienter à tout moment, avec vos mots :

- « garde tous les PDF »
- « supprime les copies en trop de presentation.mp4 »
- « ne touche jamais au projet *Mémoire* »
- « stop »

## Vos données restent à vous

- Tout ce qu'Uploads Cleaner écrit (réglages, réponses, rapports) reste **sur votre ordinateur** : dans un dossier `.uploads-cleaner` de votre dossier personnel pour le skill, dans votre navigateur pour l'extension et le marque-page (un bouton du panneau l'efface). Rien n'est envoyé ailleurs.
- Il utilise claude.ai **comme vous le feriez**, par la page normale. Pas d'API cachée, pas de mot de passe.
- **À savoir :** supprimer un fichier importé n'efface **pas** le texte que Claude en a déjà extrait dans une conversation. Pour l'effacer aussi, il faut supprimer la conversation elle-même.
- **Interroger** un chat ajoute un message dans ce chat et consomme un peu de votre quota Claude. Uploads Cleaner vous dit toujours combien de chats il va interroger et vous demande votre accord avant.

## État : bêta

Uploads Cleaner fonctionne sur de vrais comptes (testé en décembre 2026 : lecture complète de 7 projets, 44 fichiers supprimés sans aucune erreur). Mais il pilote la page web de claude.ai, qui peut changer à tout moment. Commencez par **Analyser**, lisez les listes, et signalez tout ce qui vous paraît bizarre dans les [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

## Limites

- **Au moindre doute, on garde.** claude.ai n'indique pas à quelle conversation appartient un fichier, donc tout est lu ; un fichier impossible à situer, une vignette sans nom ou une réponse floue, et le fichier est gardé ou mis « en doute ».
- **Les fichiers retrouvés nulle part** (conversation supprimée) sont supprimés par défaut, seulement si tous les projets et conversations ont été lus jusqu'au bout. Vous pouvez choisir « en doute » ou « garder » à la place.
- **Lire est gratuit, demander coûte un peu de quota** (un message par endroit qui contient des fichiers, réponses mémorisées). La première analyse d'un gros compte prend du temps, les suivantes vont plus vite.
- **Bêta :** la page de claude.ai peut changer ; la lecture des conversations classiques n'est pas encore testée sur de gros comptes ; la lecture ne reconnaît claude.ai qu'en français et en anglais (autres langues : les fichiers restent « en doute ») ; sur ordinateur seulement, gardez l'onglet visible pendant la lecture.

## Contribuer

claude.ai change de temps en temps. Quand le mode réparation d'Uploads Cleaner trouve une correction, il peut préparer une issue ou une pull request pour ce dépôt, **sans aucune donnée personnelle, et après vous avoir montré le texte avant tout envoi**. Les signalements de bugs et les idées sont les bienvenus dans les [Issues](https://github.com/0lympedegouges/Claude-uploads-cleaner/issues).

L'extension et le marque-page sont construits à partir des mêmes scripts : après toute modification dans `skills/uploads-cleaner/scripts/` ou `templates/`, lancez `node tools/build-bookmarklet.mjs` (avec `npm i --no-save esbuild` pour un résultat plus léger). Il met à jour `docs/install.html`, le dossier `extension/` et `docs/uploads-cleaner-extension.zip`.

Les captures du README sont faites avec des données fictives : `docs/demo/make-demo.ps1` (Windows, utilise Microsoft Edge).

## Licence

[MIT](LICENSE)

*Claude Uploads Cleaner est un projet indépendant et non officiel, créé par une utilisatrice de Claude. Il n'est ni affilié à Anthropic, ni approuvé, ni soutenu par Anthropic. « Claude » et « Anthropic » sont des marques d'Anthropic, PBC.*
