# Journal des Modifications — Azot Browser (`CHANGELOG_CODEX.md`)

> **Instruction pour Codex CLI** : Ce fichier sert de mémoire persistante entre les sessions. À chaque tâche accomplie, ajoute une nouvelle entrée en haut de la liste chronologique avec la date, les fichiers impactés, ce qui a été réalisé et ce qu'il reste à faire.

---

## Dépôt Windows Azot 1.1 — 02/12/2026 14:30 (Paris)

- Création de GitHub-Azot-1.1 à partir des sources actives. README, .gitignore, package.json, package-lock.json, main.js, src/main/index.js, assets/azot-orbital.png, scripts/generate-icons.ps1, scripts/finish-windows-metadata.cjs et build/{icon.ico,installer.nsh}. Dépendances locales, prototypes obsolètes et anciens exécutables exclus des sources.
- Deux cibles Windows x64, assistant NSIS avec choix du dossier et désinstallation native. Icône officielle à dix tailles. Le schéma electron-builder 26 utilise win.signtoolOptions.publisherName pour le nom du certificat et build.copyright pour LegalCopyright.
- Compilation du dossier win-unpacked avec le runtime Electron 33.4.11 local. Contrôle du PE de Azot.exe : Azot, Axel LEFEBVRE, Azot Browser, version 1.1.0, copyright 2026 et dix images d’icône identiques au fichier ICO. Aucun certificat configuré. Présence des sources, de l’icône et des dépendances contrôlée dans app.asar.
- Les deux enveloppes Portable et Setup restent à construire. Le téléchargement des outils electron-builder a échoué avec EACCES sur HTTPS ; le 7-Zip local 9.10 ne prend pas en charge les options requises. Reprendre npm run dist avec accès aux outils, puis tester installation, raccourcis et désinstallation dans une session Windows.

## Commandes d’onglets et hibernation continue — 02/12/2026 11:45 (Paris)

- Les boutons Onglet et Privé partagent deux colonnes égales de 34 px de haut. L’onglet privé sélectionné reçoit un contour et son badge est centré.
- En hibernation, toute sélection ferme les vues inactives avant le réveil de l’onglet choisi et conserve les métadonnées. Une purge immédiate puis périodique (15 s) libère les caches des sessions ouvertes, appelle le GC et demande au renderer actif de libérer ses ressources inutilisées. Le minuteur reprend au démarrage si le réglage est actif et s’arrête à la désactivation ou à la fermeture.
- Chromium reçoit renderer-process-limit=2 et disable-gpu-shader-disk-cache.
- Fichiers : src/main/index.js, src/preload/tab-memory.js, src/renderer/index.html, src/renderer/chrome.css, CHANGELOG_CODEX.md.
- Tests : node --check réussi ; sous Edge headless, mesures de 100 × 34 px en vertical et 74 × 34 px en horizontal pour chacun des deux boutons, au même niveau. Test isolé réussi pour la sélection, la cadence et l’arrêt des purges. npm start quitte avec le code 1, également avec profil isolé. La consommation en navigation reste à mesurer sous Electron.

## Hibernation extrême — 02/12/2026 11:37 (Paris)

- Le bouton de navigation et l’interrupteur « Performances & Mémoire » partagent une préférence persistante. Le badge Actif et le croissant de veille indiquent le mode et les onglets déchargés.
- Azot ferme les WebContents inactifs à l’activation et lors des changements d’onglet. Il conserve en mémoire URL, titre, favicon et statut privé, puis recharge la page à la sélection. À l’activation, il vide les caches HTTP, de code et DNS de la session par défaut, déclenche le GC du main et demande un relevé mémoire frais.
- La toile reste statique et le contexte audio ambiant est fermé. Le graphe passe à un relevé toutes les 5 secondes. La désactivation rétablit les conditions normales de lecture, d’animation et de mesure (1,5 s).
- Fichiers modifiés : `src/main/index.js`, `src/preload/index.js`, `src/renderer/{index.html,chrome.css,chrome.js,home.js}`, `CHANGELOG_CODEX.md`.
- Validation : syntaxe JavaScript et test isolé d’activation, de fermeture, de réveil et de désactivation. Electron quitte avec le code 1 lors de npm start, également avec un profil isolé. La baisse réelle de RAM et le parcours graphique sont à vérifier dans une session Windows interactive.

## Empreinte mémoire au démarrage — 02/12/2026 11:32 (Paris)

- Fichiers modifiés : `src/main/index.js` et `CHANGELOG_CODEX.md`.
- Au lancement, V8 reçoit un plafond de 128 Mo pour son ancienne génération et l’option optimize-for-size. Les caches disque et média sont limités à 10 Mio chacun. La limite existante de quatre processus de rendu est conservée.
- L’accueil normal ou privé reste dans le renderer de l’interface. La première navigation crée la vue web de l’onglet. Les onglets restaurés en arrière-plan attendent leur première sélection.
- La fenêtre du splash est détruite à la fin de son animation CSS. Un délai de secours garantit la révélation de la fenêtre principale. Le GC du processus principal est appelé après chargement lorsqu’il est disponible. Les vues utilisent le background throttling, explicitement réactivé lors du changement d’onglet.
- Validation : contrôles syntaxiques et test isolé du cycle des vues réussis. Empreinte RAM au lancement non mesurée : Electron quitte avant l’affichage (npm start, code 1, également essayé avec profil isolé). Le pic de démarrage et le total stabilisé après le splash restent à relever sur un bureau Windows.

## Jeu de travail privé et échelle du graphe RAM — 02/12/2026 11:26 (Paris)

- Fichiers modifiés : `src/main/index.js`, `src/renderer/chrome.js` et `CHANGELOG_CODEX.md`.
- Windows : relevé asynchrone de WorkingSetPrivate sur les PID Electron distincts, processus principal inclus. Une requête groupée, partagée entre appels concurrents, convertit les octets en Mo. Si la mesure est indisponible, le compteur marque la somme des privateBytes Electron (Kio / 1024) comme estimation.
- Graphe : bornes recalculées sur les 36 derniers relevés avec marge proportionnelle et arrondi à 5 Mo. L’infobulle indique la plage visible.
- Vérification : node --check réussi sur les deux scripts. Test à entrées contrôlées réussi pour les conversions, la déduplication, le cache et le repli. npm start depuis le projet quitte avec le code 1, y compris avec un profil isolé. WMI renvoie un refus d’accès dans cet environnement. Comparaison visuelle à réaliser dans une session Windows interactive.

## Panneaux opaques, mesures RAM et navigation privée — 01/12/2026 20:10 (Paris)

- Les cinq panneaux recouvrent l’accueil avec la couleur opaque du thème. L’accueil devient inerte et son animation et son ambiance sonore sont suspendues.
- Le compteur et la courbe interrogent `get-real-memory-usage` toutes les 1,5 s. Le total utilise les octets privés sous Windows et le working set ailleurs. La purge décharge les WebContents inactifs.
- La navigation privée est accessible depuis la barre, l’accueil et Ctrl+Shift+N. Les onglets privés partagent une partition en mémoire. Les téléchargements y sont bloqués. Les visites, popups et onglets privés sont exclus des journaux et de la restauration. Le dernier onglet déclenche le nettoyage du stockage et du cache.
- Fichiers modifiés : `src/main/index.js`, `src/preload/index.js`, `src/renderer/{index.html,renderer.js,home.js,chrome.js,chrome.css}`, `CHANGELOG_CODEX.md`.
- Validation : syntaxe JavaScript et test isolé des exclusions, du nettoyage et de la somme mémoire. Electron a quitté avec le code 1 au lancement par npm et Playwright dans cet environnement. Restent à vérifier en session Windows interactive le rendu des panneaux, les parcours privés et la comparaison avec les compteurs Windows.

## [v1.1.0] — Injection Chrome Web Store compatible SPA (2026-11-30 Europe/Paris)
- **Fichiers modifiés** : `src/main/index.js`, `src/renderer/azot-panels.js`, `CHANGELOG_CODEX.md`.
- **Store SPA** : un observateur global `web-contents-created` écoute `did-finish-load`, `did-navigate` et `did-navigate-in-page`. Les fiches Chrome Web Store reçoivent un bouton flottant Azot, réévalué par MutationObserver et polling léger toutes les 800 ms; il disparaît hors d’une fiche extension.
- **Installation** : le bouton lance le flux CRX local existant et affiche l’état d’installation. Le panneau Extensions accepte aussi une URL complète ou un ID Chrome Web Store, en plus d’un dossier non empaqueté.
- **Validation** : `node --check src/main/index.js` et `node --check src/renderer/azot-panels.js` réussissent. Le test graphique Store reste à faire dans la session Electron interactive.

## [v1.1.0] — Thèmes dynamiques et CRX ZIP robuste (2026-11-30 Europe/Paris)
- **Fichiers modifiés** : `src/main/index.js`, `src/renderer/azot-panels.js`, `CHANGELOG_CODEX.md`.
- **Thèmes** : sélecteur Azot sombre / clair / OLED restauré dans les paramètres; il applique immédiatement les variables CSS globales à la navigation, onglets et panneaux et persiste dans `localStorage`.
- **Extensions Store** : l’extraction cherche désormais explicitement la signature ZIP `PK\\x03\\x04` après l’en-tête CRX, et le chargement autorise l’accès fichiers de l’extension.
- **Historique Git** : `.git` reste absent de cette copie; aucune révision ne pouvait être consultée.

## [v1.1.0] — Splash officiel garanti non bloquant (2026-11-30 Europe/Paris)
- **Fichiers modifiés** : `src/main/index.js`, `CHANGELOG_CODEX.md`.
- **Identité** : le faux monogramme SVG est supprimé. Le splash utilise désormais le fichier officiel `azot logo.png` déjà présent dans le projet, encodé localement en data URI, avec fondu, échelle et rotation douce.
- **Fiabilité** : la fenêtre principale est révélée après le premier de `ready-to-show` ou `did-finish-load`, avec une durée minimale de splash de 1 200 ms. Un garde-fou indépendant à 2 500 ms appelle impérativement `show()`/`focus()` et détruit le splash, même si l’événement de chargement ne survient jamais.
- **Validation** : `node --check src/main/index.js` réussi. Le lancement GUI reste à confirmer dans la session bureau locale via `npm.cmd start`.

## [v1.1.0] — Splash natif et en-têtes Chrome Web Store (2026-11-30 Europe/Paris)
- **Fichier modifié** : `src/main/index.js`, `CHANGELOG_CODEX.md`.
- **Démarrage** : ajout d’une fenêtre splash native 380×380, always-on-top, avec logo SVG orbital et progression animée. La fenêtre principale reste cachée durant 1 400 ms puis apparaît en fondu, avant fermeture du splash; les `WebContentsView` ne peuvent donc plus recouvrir l’animation.
- **Chrome Web Store** : les requêtes Store et `clients2.google.com` reçoivent désormais le User-Agent et les Client Hints Chrome 131 cohérents.
- **Validation** : lancement `npm.cmd start` confirmé par l’utilisateur (code 0); le warning Ghostery est un fallback connu et non bloquant.

## [v1.1.0] — Restauration des réglages et Chrome Web Store (2026-11-30 Europe/Paris)
- **Fichiers modifiés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/azot-panels.js`, `CHANGELOG_CODEX.md`.
- **Paramètres** : vue restaurée et enrichie : apparence, recherche personnalisée, démarrage, raccourcis, Shield, pop-ups, Guard, cookies tiers, VirusTotal, certificats, audio UI/menu, téléchargements, veille, Host et extensions.
- **Chrome Web Store** : User-Agent et Client Hints Chrome pour le Store, interception de l’action d’installation, téléchargement CRX officiel, décapsulation CRX2/CRX3, extraction locale et chargement immédiat via `loadExtension`.
- **Menu** : autoplay autorisé au niveau Chromium, synthèse ambient planifiée en boucle et arrêt ciblé au changement d’onglet, perte de focus ou minimisation. L’overlay de lancement reste 1,2 s puis est supprimé du DOM.
- **Historique Git** : le dossier de travail fourni ne contient pas de dépôt Git (`.git` absent), donc aucune révision `HEAD~1` n’était disponible ; les options ont été reconstituées depuis les APIs et sources présentes.

## [v1.1.0] — Panneaux locaux, accueil interactif et résilience hors ligne (2026-11-30 Europe/Paris)
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/renderer/index.html`, `src/renderer/azot-panels.js`, `src/renderer/azot-panels.css`, `CHANGELOG_CODEX.md`.
- **Téléchargements & historique** : vues locales refondues avec recherche immédiate, suppression unitaire/globale, ouverture du fichier ou de son dossier et indicateur de progression. Aucune synchronisation distante n’est introduite.
- **Extensions Chromium** : les extensions décompressées sont chargées via `session.defaultSession.loadExtension`, persistées et administrables (ajout, activation, désactivation, suppression). Le panneau propose également l’accès guidé au Chrome Web Store dans Azot.
- **Accueil & audio** : la page Nouvel onglet utilise désormais un canvas de réseau de nœuds léger, et une ambiance Web Audio synthétisée à faible volume, coupée dès que la vue perd visibilité ou le focus; elle ne touche jamais à l’audio des autres webviews.
- **Performance & interface** : flags de réduction de travail Chromium, veille d’onglets existante conservée, animation de lancement sous 800 ms et préférence persistante de barre verticale gauche / horizontale haute avec recalcul des `WebContentsView`.
- **Hors-ligne** : `ERR_INTERNET_DISCONNECTED` ouvre une page Azot avec Démineur jouable, chrono, drapeaux, rejouer et retour automatique à l’URL lors du retour réseau.
- **Validation** : `node --check` passe pour `src/main/index.js`, `src/preload/index.js`, `src/renderer/renderer.js` et `src/renderer/azot-panels.js`.
- **Prochaines étapes recommandées** : test graphique Electron manuel (Store Chrome et extension décompressée réelle, disposition horizontale, téléchargement, reprise réseau) et test de packaging Windows.

## [v1.1.0] — Démarrage automatique tolérant (2026-11-22 Europe/Paris)
- **Fichier modifié** : `installer/main.js`.
- **Registre Windows** : l’ajout/suppression de `Azot Browser` dans `HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run` utilise désormais `reg.exe`. Les suppressions et enregistrements dans Applications installées sont best-effort : une clé/valeur absente ne peut plus faire échouer l’installation.
- **Raccourcis** : leur création est optionnelle et n’interrompt pas la copie si Windows refuse ponctuellement l’automatisation Shell.
- **Validation** : `node --check installer/main.js` réussit; aucune commande `Remove-ItemProperty` n’est conservée dans le flux d’installation.

## [v1.1.0] — Pont IPC et progression de l’installeur (2026-11-22 Europe/Paris)
- **Fichiers modifiés** : `installer/main.js`, `installer/preload.js`, `installer/index.html`.
- **Pont sécurisé** : la fenêtre d’installation garde l’isolation de contexte et l’absence de Node dans le renderer, mais désactive son sandbox pour charger le preload Electron. `window.installerAPI` expose désormais les méthodes `getDefaults`, `selectDirectory`, `install`, `uninstall`, `launchAzot` et `onProgress` attendues par l’UI.
- **Chemin réel** : le vrai chemin `%LOCALAPPDATA%\\Programs\\Azot` est fourni dès le chargement et tout placeholder contenant `...` est remplacé côté main.
- **Installation fiable** : copie via `fs.cpSync`, filtrage de `user-data` et `.ready`, progression 15/45/75/90/100 %, et retours structurés `{ ok, installDir }` ou `{ ok: false, error }`.
- **Erreurs visibles** : les actions Installer/Désinstaller attrapent maintenant les rejets IPC, réactivent leur bouton et affichent le message exact au lieu de rester à 0 %.
- **Validation** : syntaxe Node vérifiée pour le main et le preload de l’installeur. Le rebuild/exécution GUI restent soumis aux verrous de `release/bundle` et aux prérequis locaux de signature déjà documentés.

## [v1.1.0] — IPC Host, DNS tunnel et navigation Electron (2026-11-22 Europe/Paris)
- **Fichier modifié** : `src/main/index.js`.
- **IPC sûr** : `host:open` accepte une URL primitive ou `{ url }`, ouvre l’onglet demandé et ne retourne plus qu’un objet clonable `{ ok, url }`.
- **Tunnel public** : la détection d’une URL `trycloudflare.com` attend jusqu’à quatre résolutions DNS, espacées de 500 ms, avant de publier l’état connecté. Un unique rechargement différé de 1,5 s traite aussi `ERR_NAME_NOT_RESOLVED`.
- **Electron moderne** : l’état et la navigation des onglets emploient `webContents.navigationHistory` lorsqu’il est disponible, avec repli de compatibilité. Aucun appel `registerPreloadScript` n’est présent dans les sources actuelles : le warning associé ne peut donc plus être émis par Azot.
- **Validation** : `node --check src/main/index.js` réussit. La validation interactive de Host en local/public doit être effectuée avec cloudflared et un accès DNS sortant.

## [v1.1.0] — Runtime Electron unifié (2026-11-21 16:00 Europe/Paris)
- **Fichiers modifiés** : `scripts/build-setup.ps1`, `src/main/main.js`, `installer/main.js`.
- **Packaging** : un seul dossier `release/bundle/` est désormais produit. Il contient `Azot.exe`, `resources/app/src`, `resources/app/installer`, les dépendances et l’icône; `app-payload`, `installer-bundle`, `AzotInstaller.exe` et `Azot-Uninstall.exe` ne sont plus construits.
- **Démarrage** : le WinExe C# archive seulement ce bundle avec `CompressionLevel.Fastest`, conserve le cache par hash `.ready`, puis lance directement `Azot.exe --azot-installer` ou transmet `--uninstall`.
- **Routage / désinstallation** : le point d’entrée principal bascule avant tout démarrage navigateur vers l’installeur; l’installation et la désinstallation travaillent désormais avec le dossier du runtime unique et l’entrée Registre cible `Azot.exe --uninstall`.
- **Validation** : les contrôles JavaScript passent. Le build local atteint la signature, mais cette session Windows ne peut pas créer le certificat (`New-SelfSignedCertificate`, `0x80070002`) et ne contient pas `rcedit.exe`; le setup signé et la mesure froid/chaud restent donc à relancer depuis une session Windows où ces outils sont disponibles.

## [v1.1.0] — Signature et icône résilientes (2026-11-21 19:30 Europe/Paris)
- **Fichiers modifiés** : `scripts/sign-binaries.ps1`, `scripts/build-setup.ps1`, `CHANGELOG_CODEX.md`.
- **Certificat** : le certificat `CN=Axel LEFEBVRE` précise désormais le fournisseur `Microsoft Enhanced RSA and AES Cryptographic Provider`, RSA-2048, SHA-256, exportation autorisée et une validité de cinq ans. Un échec CNG devient un avertissement non bloquant.
- **Icône PE** : le build cherche `rcedit` dans `build/` et les dépendances locales, puis tente le téléchargement officiel de `rcedit-x64.exe`. Une absence réseau laisse le build continuer avec l’icône runtime `Azot.ico`.
- **Robustesse** : la suppression des anciens artefacts de build réessaie les verrous transitoires Windows avant d’échouer.
- **Validation** : l’environnement n’a pas pu joindre GitHub pour rcedit. Une seconde tentative de build a été arrêtée par des fichiers de l’ancien `release/bundle/resources/app/node_modules` verrouillés par un processus externe; aucun setup final ni signature ne peut être déclaré tant que ce verrou persiste.

## [v1.1.0] — Cache de lancement setup (2026-11-21 15:35 Europe/Paris)
- **Fichiers modifiés** : `src/main/main.js`, `installer/main.js`, `scripts/build-setup.ps1`.
- **Cache** : `payload.zip` utilise Fastest et le lanceur conserve son extraction par hash avec marqueur `.ready`.

## [v1.1.0] — Lanceur WinExe natif sans IExpress (2026-11-21 15:25 Europe/Paris)
- **Fichier modifié** : `scripts/build-setup.ps1`.
- **Packaging** : IExpress, ses fichiers SED et MakeCab sont supprimés. Le script archive l’arborescence Electron complète dans `release/payload.zip` et compile `Azot-Setup-1.1.0.exe` comme WinExe C# avec l’archive en ressource managée.
- **Exécution** : le lanceur extrait silencieusement le bundle dans un répertoire TEMP déterministe, préserve `resources/`, `locales/` et `app-payload/`, puis démarre `AzotInstaller.exe` sans console.
- **Identité** : icônes régénérées, rcedit appliqué si disponible et signature appelée sur les binaires application/installateur/désinstalleur/lanceur.

## [v1.1.0] — UI installateur compacte et chrome Windows (2026-11-21 15:15 Europe/Paris)
- **Fichiers modifiés** : `installer/index.html`, `installer/renderer.js`, `installer/style.css`, `installer/main.js`, `scripts/build-setup.ps1`.
- **Interface** : fenêtre frameless carbone 460 × 540, barre de titre déplaçable, onglets Installer/Désinstaller, contrôles courts et progression fine.
- **IExpress/icônes** : extraction silencieuse et manifeste configuré avec `ShowInstallProgramWindow=1`, `HideExtractAnimation=1`, icône/index; injection PE via rcedit lorsqu’il est installé localement.

## [v1.1.0] — Stabilisation IExpress asynchrone (2026-11-21 15:08 Europe/Paris)
- **Fichier modifié** : `scripts/build-setup.ps1`.
- **Correctif** : le build attend désormais jusqu’à 25 minutes l’écriture réelle de `Azot-Setup-1.1.0.exe` par MakeCab, lancé de manière asynchrone par IExpress pour une charge Electron volumineuse.
- **Validation** : MakeCab a été observé actif sur la charge utile; ne pas relancer le build tant que ce processus travaille.

## [v1.1.0] — Dépôt source Azot-GitHub préparé (2026-11-21 14:50 Europe/Paris)
- **Dossier créé** : `Azot-GitHub/` à la racine de l’espace de travail.
- **Contenu** : toutes les sources de la v1.1.0 nécessaires à la construction sont copiées : `src/`, `installer/`, `installer-ui/`, `scripts/`, `build/`, `docs/`, `.github/` et les manifestes/documentation à la racine. Les dépendances, releases et binaires générés n’y figurent pas.
- **Git** : dépôt initialisé sur `main` et commit initial créé : `7f8500f feat: release Azot Browser v1.1.0`.
- **Repère installateur** : les sources de l’installeur sont dans `Azot-GitHub/installer/`; le build est déclenché par `npm run build:setup` et sa logique est dans `Azot-GitHub/scripts/build-setup.ps1`.
- **Prochaines étapes recommandées** : exécuter la compilation depuis une session Windows interactive, puis ajouter le remote GitHub et pousser `main`.

## [v1.1.0] — Installation native, désinstallation UI et signature locale (2026-11-21 14:45 Europe/Paris)
- **Fichiers modifiés/créés** : `src/main/main.js`, `installer/main.js`, `installer/preload.js`, `installer/renderer.js`, `scripts/build-setup.ps1`, `scripts/sign-binaries.ps1`, `CHANGELOG_CODEX.md`.
- **Icônes Windows** : `com.azot.browser` est déclaré avant `whenReady` dans les points d’entrée application/installateur; chaque fenêtre Electron reçoit l’icône officielle résolue selon le contexte dev/packagé. Les ressources `build/icon.ico` et `build/icon.png` sont présentes.
- **Désinstallation native** : l’API isolée est maintenant `window.installerAPI`; l’assistant prend en charge `--uninstall`, propose l’effacement facultatif des données et supprime processus, raccourcis, démarrage automatique, inscription Applications installées et dossier après fermeture. Le build embarque un runtime `Azot-Uninstall.exe` autonome dans la charge utile.
- **Registre/signature** : inscription Azot dans `HKCU\\...\\Uninstall\\Azot` avec auteur, version, icône, emplacement et options NoModify/NoRepair. Le script de signature crée au besoin un certificat SHA-256 `CN=Axel LEFEBVRE` dans le magasin utilisateur et signe les binaires produits.
- **Validation** : syntaxe Node et PowerShell vérifiée; icônes contrôlées. La génération finale IExpress doit être relancée dans une session Windows interactive, l’exécution précédente restant bloquée par cet environnement non interactif.
- **Prochaines étapes recommandées** : lancer `npm run build:setup`, vérifier `Get-AuthenticodeSignature release\\Azot-Setup-1.1.0.exe`, puis exécuter installation/désinstallation sur un compte de test.

## [v1.1.0] — Chaîne d’installation Windows autonome et publication GitHub (2026-11-21 14:30 Europe/Paris)
- **Fichiers modifiés/créés** : `src/main/index.js`, `installer/package.json`, `installer/main.js`, `installer/preload.js`, `installer/index.html`, `installer/renderer.js`, `installer/style.css`, `scripts/build-setup.ps1`, `package.json`, `README.md`, `LICENSE`, `.github/workflows/release.yml`, `.gitignore`, `CHANGELOG_CODEX.md`.
- **Identité native** : `com.azot.browser` est déclaré avec `app.setAppUserModelId`; toutes les BrowserWindows Azot utilisent `build/icon.ico` en développement et `Azot.ico` près de l’exécutable en production.
- **Installateur** : ajout d’un installateur Electron frameless noir/verre, avec choix de dossier, raccourci Bureau, lancement au démarrage, copie de la charge utile, raccourci Menu Démarrer, inscription HKCU Applications installées et désinstalleur PowerShell/BAT complet.
- **Build sans electron-builder** : `npm run build:setup` assemble les deux runtimes Electron locaux, supprime explicitement `resources/default_app.asar`, produit les bundles `release/app-payload` et `release/installer-bundle`, puis prépare le SED IExpress signé de l’icône Azot.
- **Documentation/release** : README v1.1.0, licence MIT Axel LEFEBVRE 2026, ignore des exécutables et workflow GitHub Actions déclenché sur `v*` pour publier `Azot-Setup-1.1.0.exe`.
- **Validation** : icônes présentes (`icon.ico` et `icon.png`), vérifications syntaxiques Node réussies. La compression locale de la charge utile a réussi; dans cette session sandbox, IExpress n’a pas finalisé son EXE en mode non interactif et la création de `../Azot-Browser-GitHub/` a été refusée car ce chemin est hors racine inscriptible.
- **Prochaines étapes recommandées** : exécuter `npm run build:setup` depuis une session Windows interactive, puis lancer la préparation Git depuis un répertoire parent inscriptible et tester installation/désinstallation sur un compte Windows vierge.

## [v1.1.0] — Azot Host : sélection En ligne persistante et tunnel observable (2026-11-21 14:03 Europe/Paris)
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/v110.js`, `src/renderer/host-online-state.js`, `src/renderer/host-network-ui.js`, `src/renderer/host-fixes.css`, `CHANGELOG_CODEX.md`.
- **Mode choisi indépendant** : le renderer conserve désormais `selectedMode` (`local`/`online`) indépendamment de `tunnelState` (`idle`/`starting`/`connected`/`error`). Un rafraîchissement du serveur local ne peut plus replacer la pilule sur Local après un clic En ligne.
- **Tunnel immédiat** : si Azot Host est déjà actif, le clic sur Mode En ligne déclenche directement `host:start-online`; sinon le prochain démarrage crée le serveur local puis le tunnel. Pendant la négociation, l’interface affiche « Connexion du tunnel public en cours... » avec un indicateur léger.
- **IPC et cloudflared** : ajout du canal de statut temps réel `azot-host:status`. Le processus principal suit stdout et stderr, publie explicitement les états `starting`, `connected` et `error`, puis fournit l’URL `trycloudflare.com` dès sa détection. L’arrêt du serveur termine toujours le processus enfant.
- **Validation** : `node --check` réussi pour le main, le preload et les scripts Host renderer. `npm start` reste à confirmer en session graphique avec accès sortant Cloudflare afin de valider l’URL publique effective.
- **Prochaines étapes recommandées** : démarrer un site réel, passer directement en Mode En ligne puis confirmer l’apparition de la carte Lien public sécurisé et ses actions Copier/Ouvrir.

## [v1.1.0] — Azot Host : LAN réel, carte publique et mode synchronisé
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/renderer/index.html`, `src/renderer/host-network-ui.js`, `src/renderer/host-fixes.css`, `CHANGELOG_CODEX.md`.
- **IP réelle** : exclusion supplémentaire du sous-réseau VirtualBox `192.168.56.x` et des interfaces TAP; dès qu’une interface Wi-Fi/Ethernet active est disponible, aucune autre catégorie de carte n’est retenue.
- **Pare-feu** : la règle UAC Azot Host autorise maintenant le port TCP actif sur tous les profils Windows (`profile=any`), utile aux réseaux Wi-Fi domestiques déclarés publics.
- **Carte publique** : le lien public sécurisé est rendu en Flexbox; URL tronquée proprement à gauche et actions `Copier` / `Ouvrir` regroupées à droite sans chevauchement.
- **Pilule de mode** : le sélecteur Local/En ligne suit l’état `preparing` ou `public` réel du tunnel, pas seulement le dernier clic.
- **Validation** : contrôles Node et démarrage Electron exécutés; la vérification de `192.168.1.x` nécessite la carte Wi-Fi/Ethernet active de la machine.
- **Prochaines étapes recommandées** : valider sur Chrome mobile avec le profil Pare-feu Windows public actif.

## [v1.1.0] — Azot Host : sélection réseau physique et pare-feu discret
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/renderer/index.html`, `src/renderer/host-network-ui.js`, `CHANGELOG_CODEX.md`.
- **IP LAN** : les interfaces WSL, vEthernet, Hyper-V, VMware, VirtualBox, Docker, Loopback, Default Switch et Bluetooth sont exclues. Les interfaces physiques Wi-Fi/Ethernet sont classées avec priorité `192.168.x.x`, puis `10.x.x.x`, puis `172.16–31.x.x`; toutes les URLs physiques valides sont exposées.
- **Pare-feu** : l’action manuelle et son état « Autorisation non disponible » sont retirés de la carte. Au démarrage d’Azot Host, une règle existante Azot Browser est vérifiée; si nécessaire, Windows demande silencieusement une élévation UAC pour autoriser `process.execPath`, sans retarder le serveur.
- **Validation** : contrôles Node et démarrage Electron réalisés; la sélection effective dépend des cartes actives et doit être confirmée sur le réseau Wi-Fi/Ethernet de la machine.
- **Prochaines étapes recommandées** : ouvrir l’URL LAN depuis un téléphone et confirmer l’UAC Pare-feu sous un compte Windows non administrateur.

## [v1.1.0] — Azot Host réseau local et tunnel public réel
- **Fichiers modifiés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/v110.js`, `src/renderer/v110-extra.css`, `CHANGELOG_CODEX.md`.
- **Réseau local** : le serveur Azot Host écoute désormais sur `0.0.0.0`; l’IPv4 LAN est déterminée avec `os.networkInterfaces()`. La carte fournit les URLs localhost et Wi-Fi/LAN, chacune copiable, ainsi qu’une commande facultative d’autorisation pare-feu Windows via `netsh`.
- **Mode public** : cloudflared est recherché/téléchargé automatiquement dans `userData/bin/cloudflared.exe`, avec suivi de progression. Son stdout et stderr sont analysés pour l’URL HTTPS `trycloudflare.com`; le processus est arrêté avec le serveur ou avant la fermeture de l’application.
- **Interface** : carte verre dépoli affinée, état pulsé, pilule Local/En ligne coulissante (260 ms), cartes d’URL, confirmation de copie et statut de tunnel sans texte technique parasite.
- **Validation** : syntaxe Node et démarrage Electron vérifiés. La validation LAN/tunnel nécessite un réseau local et l’accès sortant à GitHub/Cloudflare.
- **Prochaines étapes recommandées** : tester depuis un téléphone connecté au même Wi-Fi, confirmer la règle pare-feu sur un compte Windows standard et vérifier un tunnel public sur un réseau sans proxy.

## [v1.1.0] — Performance, mises à jour et Azot Host
- **Créateur** : Axel LEFEBVRE. **Krypt** reste explicitement hors périmètre et réservé à v1.1.1.
- **Fichiers modifiés/créés** : `package.json`, `package-lock.json`, `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/v110.js`, `src/renderer/v110.css`, `CHANGELOG_CODEX.md`.
- **RAM** : flags Chromium de sobriété ajoutés; les onglets inactifs passent en veille selon 1/3/5 minutes ou Jamais. Leur `WebContentsView` est fermé, l’URL/métadonnées sont gardées, puis la vue est recréée au clic. Le panneau Performance expose la RAM via `app.getAppMetrics()` et un bouton de libération immédiate.
- **Mises à jour** : contrôle GitHub de `CeBonVieuxAxel/Azot-Browser` au démarrage et depuis À propos; notification et ouverture de l’installeur Windows de release lorsqu’une version est plus récente.
- **Azot Host** : serveur HTTP Node local à port libre, MIME usuels, choix de dossier, ouverture dans un onglet et arrêt instantané. Le mode public prépare un tunnel cloudflared depuis `userData` et affiche l’URL publique dès qu’elle est détectée.
- **Base produit** : Shield, pop-ups/VirusTotal, téléchargements, historique granulaire, fenêtre frameless, raccourcis, thème Silver Ice et audio synthétisé sont conservés dans la livraison 1.1.0.
- **Validation** : vérifications syntaxiques Node et démarrage Electron exécutés; les flux réseau externes (GitHub/cloudflared) demandent une validation interactive avec réseau.
- **Prochaines étapes recommandées** : valider le tunnel cloudflared et le téléchargement d’installeur sur Windows, puis mesurer les gains de RAM sur une navigation longue.

## [v1.0.1] — Azot Shield au premier plan natif
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/preload/index.js`, `src/preload/shield.js`, `src/renderer/index.html`, `src/renderer/shield-launcher.js`, `src/renderer/shield-popover.html`, `src/renderer/shield-window.js`, `src/renderer/shield-window.css`, `CHANGELOG_CODEX.md`.
- **Empilement natif** : le popover Shield HTML de la fenêtre principale est supprimé. Une `BrowserWindow` enfant transparente sans bordure (340 × 440) est créée et réutilisée : elle se place sous le bouton bouclier, reste dans la zone visible de l’écran et passe nécessairement au-dessus des `WebContentsView`.
- **Cycle de vie** : le panneau se masque sur perte de focus, nouvel appui sur Shield ou Échap; le contenu joue une animation d’apparition locale.
- **Synchronisation** : une passerelle preload dédiée et minimale alimente la fenêtre avec l’état des onglets, compteurs, modes et pop-ups; les actions existantes Shield, ouverture explicite et VirusTotal conservent leur effet immédiat sur la fenêtre principale.
- **Validation** : syntaxe Node et démarrage Electron vérifiés. L’affichage de premier plan doit être confirmé par clic dans une session graphique Electron.
- **Prochaines étapes recommandées** : contrôler le placement du panneau sur une configuration multi-écrans et à différents facteurs de mise à l’échelle Windows.

## [v1.0.1] — Popover Azot Shield et contrôle des pop-ups
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/shieldPopover.js`, `src/renderer/shield-popover.css`, `CHANGELOG_CODEX.md`.
- **Azot Shield** : ajout d’un popover verre dépoli compact, fermé au clic extérieur ou à Échap, avec interrupteur principal, mode Standard/Agressif/Désactivé persistant, statistiques cumulées/par onglet et estimation de temps gagné à 140 ms par requête bloquée.
- **Pop-ups** : le processus principal journalise les ouvertures interceptées (URL, domaine source, horodatage) lorsque le bloqueur est actif; le popover permet la réouverture explicite et l’effacement de la trace.
- **VirusTotal** : un lien intercepté peut être ouvert directement sur son rapport de détection VirusTotal avec un identifiant URL Base64 URL-safe sans padding.
- **Validation** : contrôles syntaxiques Node et démarrage Electron lancés; les scénarios interactifs (pop-up réel et sortie audio) doivent être confirmés dans une session graphique.
- **Prochaines étapes recommandées** : tester sur plusieurs sites les faux positifs du mode Agressif et ajuster les règles locales si nécessaire.

## [v1.0.1] — Contraste Silver Ice, contrôles Windows et audio fiable
- **Fichiers modifiés** : `src/renderer/style.css`, `src/renderer/renderer.js`, `src/renderer/soundEngine.js`, `CHANGELOG_CODEX.md`.
- **Thèmes** : la palette globale repose maintenant sur `--bg-app`, `--bg-panel`, `--bg-surface`, `--border-color`, `--text-primary`, `--text-muted`, `--accent-color` et `--accent-text`. Silver Ice devient un thème givre sombre lumineux contrasté (texte `#f1f6fc`) appliqué aux settings, historiques, téléchargements, sidebar, cartes et omnibox.
- **Formulaires** : les ranges utilisent l'accent du thème; les selects et leurs options déclarent un schéma sombre et des couleurs lisibles sur Windows. Les contrôles prioritaires des Settings (position, moteur, démarrage) sont remplacés à l'affichage par des pilules segmentées.
- **Audio** : la frappe écoute globalement en phase capture, ignore les modificateurs/répétitions, reprend l'`AudioContext` suspendu et utilise une enveloppe de 18 ms plus audible avec variation mécanique discrète.
- **Validation** : vérifications syntaxiques renderer et lancement `npm start` effectués sans erreur de démarrage; la validation perceptuelle reste à confirmer dans une session Electron graphique.
- **Prochaines étapes recommandées** : contrôler manuellement Silver Ice sur Windows et ajuster le volume par défaut seulement après écoute sur casque et haut-parleurs.

## [v1.0.1] — Correctifs SVG, rechargement et frappe audio
- **Fichiers modifiés/créés** : `src/renderer/index.html`, `src/renderer/icon-fixes.css`, `src/renderer/soundEngine.js`, `src/renderer/renderer.js`, `CHANGELOG_CODEX.md`.
- **Icônes** : remplacement des glyphes Recharger, Azot Guard et Extensions par des SVG vectoriels bornés dans leur `viewBox 0 0 24 24`; Guard utilise maintenant un bouclier stable et Extensions un jeu de blocs modulaires.
- **Rechargement** : le SVG est maintenant un bloc avec boîte de transformation et origine strictement centrées; le survol joue une demi-rotation fluide et l’état de chargement une rotation continue centrée.
- **Audio de saisie** : `playKeystroke(key)` synthétise un bruit passe-bande de 12 ms et une micro-impulsion sinusoïdale; les touches Backspace et Enter sont plus graves. L’écoute couvre l’omnibox, les recherches et les champs de formulaires, sans jouer pour les modificateurs ni les répétitions, et respecte le toggle audio UI.
- **Validation** : syntaxe Node vérifiée pour les modules renderer; lancement `npm start` sans erreur de démarrage. Le contrôle visuel et audio final nécessite une session Electron avec bureau interactif.
- **Prochaines étapes recommandées** : vérifier sur un écran Windows le centrage visuel du rechargement pendant une navigation lente et confirmer les niveaux sonores selon le périphérique de sortie.

## [v1.0.1] — Fenêtre native, téléchargements et réglages complets
- **Fichiers modifiés/créés** : `package.json`, `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/style.css`, `src/renderer/renderer.js`, `src/renderer/soundEngine.js`, `CHANGELOG_CODEX.md`.
- **Chrome frameless** : en-tête de sidebar déplaçable via `-webkit-app-region: drag`, avec contrôles explicitement non-déplaçables et double-clic pour maximiser/restaurer.
- **Icônes et mouvement** : commandes converties en SVG cohérents, animations à 200 ms pour navigation, rechargement, historique, téléchargements, réglages et Shield.
- **Téléchargements** : interception `will-download`, persistance JSON dans `userData`, progression en direct, ouverture de fichier/dossier et effacement de liste.
- **Historique et réglages** : purge 7 h, 24 h ou complète; page dédiée Azot Settings (apparence, recherche, sécurité, téléchargements/audio et à propos), avec thèmes v1.0.1 et attribution Axel LEFEBVRE.
- **Audio** : module Web Audio API sans fichier externe, signatures de survol et clic propres aux commandes, activables et réglables dans les paramètres.
- **Validation** : contrôles syntaxiques Node réussis pour main, preload et renderer. La validation manuelle Electron (déplacement fenêtre, audio, téléchargement réel) reste à effectuer sur un bureau graphique.
- **Prochaines étapes recommandées** : vérifier manuellement les parcours de téléchargement et les comportements frameless sur Windows, macOS et Linux avant publication du build v1.0.1.

## [v1.0.0-beta] — Préparation GitHub & Installeurs
- **Fichiers créés/modifiés** : `package.json`, `.gitignore`, `build/icon.png`, `build/icon.ico`, `build/icon.icns`, `scripts/generate-icons.ps1`, `.github/workflows/release.yml`, `README.md`, `CONTRIBUTING.md`, `LICENSE`, `CHANGELOG_CODEX.md`.
- **Electron Builder** : manifeste de publication ajouté (`com.azot.browser`, produit Azot, sortie `release/`, ASAR, logo embarqué dans l’application et ressources supplémentaires). Cibles configurées : NSIS installable avec choix de dossier et raccourcis + portable sous Windows, DMG/ZIP sur macOS, AppImage/DEB sous Linux.
- **Ressources** : `build/icon.png` 512 px, `icon.ico` et `icon.icns` ont été générés depuis `azot logo.png` via le script reproductible `npm run icons` (Windows). Le logo original reste inclus dans l’ASAR et également copié vers les ressources de l’application.
- **Dépôt public** : ajout de la licence MIT 2026, d’un `.gitignore` de distribution, d’un guide de contribution et d’un README de release. Le workflow GitHub Actions construit et publie automatiquement les artefacts des trois plateformes lorsqu’un tag `v*` est poussé.
- **Validation** : génération locale des trois icônes réussie et configuration JSON validée par npm. `npm run pack` a été lancé mais ne peut pas s’exécuter dans cet environnement : `electron-builder` n’a pas pu être téléchargé car le registre npm est inaccessible ici. Le workflow GitHub exécutera `npm install` sur les runners connectés avant de compiler.
- **Prochaines étapes recommandées** : relancer `npm install` avec accès au registre, committer le lockfile mis à jour puis exécuter `npm run pack` avant de pousser le premier tag `v1.0.0-beta.1`; ajouter les secrets de signature/notarisation macOS et Windows avant une distribution grand public.

## [2026-11-19 — Europe/Paris] — Finition cinétique : reload, identité et matière atomique
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/renderer/index.html`, `src/renderer/polish.css`, `src/renderer/polish.js`, `CHANGELOG_CODEX.md`.
- **Rechargement** : icône SVG remplacée à l’initialisation par une flèche circulaire équilibrée (`24 × 24`, `18 px`, trait `1.8`, coins et terminaisons arrondis). Sa rotation joue au clic et tourne continûment pendant un chargement, sans modifier le zoom existant au survol.
- **Nouvel Onglet** : logo original porté à `96 × 96 px`, auréolé subtilement, avec rotation lente continue sur 25 secondes et accentuation au survol.
- **Scène atomique** : ajout d’un Canvas 2D sans dépendance affichant des atomes anthracite/argent en profondeur (tailles, gradients métalliques et flou de distance). La boucle `requestAnimationFrame` applique une parallaxe et une force ressort amortie autour du curseur; le canvas est non capturant et demeure derrière le contenu.
- **Prochaines étapes recommandées** : vérifier visuellement les contrastes de la scène sur un écran OLED et réduire le nombre d’atomes sur les appareils très basse consommation si nécessaire.

## [2026-11-19  — Europe/Paris] — Passe de finition : identité, navigation et panneaux fondamentaux
- **Fichiers modifiés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/renderer.js`, `src/renderer/style.css`, `CHANGELOG_CODEX.md`.
- **Logo officiel** : intégration stricte du fichier original `azot logo.png` (son espace est encodé dans l’URL) dans la sidebar, en `24 × 24 px` avec `object-fit: contain`. La page Nouvel Onglet l’embarque depuis le même fichier en data URI, en `60 × 60 px`, avec respiration et halo discrets ; aucun monogramme de remplacement ne subsiste.
- **Chrome raffiné** : remplacement des commandes principales par des SVG cohérents (18 px, traits 1,75), cibles de 32 px, tooltips rapides, transitions ressort `180ms cubic-bezier(.22,1,.36,1)`, état actif à `0.94` et survol à `1.16`. Les sections de sidebar, badges de raccourcis, favicon et fermeture d’onglets ont été réalignés.
- **Historique** : persistance JSON dans `userData`, recherche instantanée, groupes Aujourd’hui / Hier / Plus ancien, ouverture en onglet, suppression unitaire et purge complète. Le `WebContentsView` actif est masqué pendant l’affichage du panneau. Raccourci `Ctrl/Cmd + H` et commande de palette pris en charge.
- **Paramètres** : choix DuckDuckGo, Google, Brave Search, Startpage ou URL personnalisée avec `%s`; démarrage Nouvel onglet/restauration de session; raccourcis NTP; Shield, Guard, cookies tiers, purge des données, accès Theme Studio et sidebar épinglée/escamotable. Les réglages sont persistés et utilisés par le processus principal.
- **Extensions** : sélecteur natif limité à un dossier, validation de `manifest.json`, chargement Electron, activation/désactivation persistante, métadonnées, suppression et raccourci `Ctrl/Cmd + Shift + E`.
- **Validation** : `node --check` réussi pour `src/main/index.js`, `src/preload/index.js` et `src/renderer/renderer.js`.
- **Prochaines étapes recommandées** : réaliser une validation manuelle Electron des extensions MV3 et de la restauration de session sur Windows/macOS/Linux; ajouter des tests d’intégration IPC automatisés.

## [2026-11-19] — Correctifs d’interaction et thème Azot Noir
- **Fichiers modifiés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/style.css`, `src/renderer/renderer.js`, `CHANGELOG_CODEX.md`.
- **Correction critique** : ajout d’une passerelle d’overlay qui masque la `WebContentsView` active pendant les palettes et panneaux, garantissant focus, saisie et clics dans les interfaces HTML.
- **Navigation** : palette focalisée immédiatement, champ de recherche réellement éditable et autofocus sur la nouvelle page, avec navigation/recherche à Entrée.
- **Direction artistique** : nouveau preset par défaut *Azot Noir* (carbone monochrome, accent blanc/argent, blur 28px) et preset OLED disponible.
- **Finitions** : monogramme typographique temporaire Azot (aucun fichier image de logo détecté dans le dépôt), badges de raccourcis alignés, fermeture d’onglet au survol et progression de chargement blanche de 2px.
- **Prochaines étapes recommandées** : ajouter le fichier logo définitif au dépôt afin de remplacer le monogramme temporaire, et persister le thème actif entre les sessions côté processus principal.

## [2026-11-19] — Refonte Sidebar verticale Azot
- **Fichiers modifiés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/style.css`, `src/renderer/renderer.js`, `docs/CAHIER_DES_CHARGES.md`, `CHANGELOG_CODEX.md`.
- **UI/UX** : remplacement total des barres horizontales par une sidebar gauche minimaliste, déployée (240px) ou compacte (56px), avec déclencheur d’omnibox sous forme de palette centrale vitrée.
- **Mouvement** : transitions `280ms cubic-bezier(0.22, 1, 0.36, 1)`, déploiement au survol, pilule active glissante, animations d’insertion/fermeture des onglets et panneaux verre fumé.
- **Rendu natif** : `WebContentsView` repositionnée sur toute la hauteur, dans un cadre de 8px, et redimensionnée par IPC à chaque état de la sidebar.
- **Nouvel onglet** : fond organique profond, grain léger, identité Azot et grille de raccourcis sans chrome parasite.
- **Validation** : contrôles syntaxiques Node réussis pour les processus principal, preload et renderer ; lancement Electron sans erreur de démarrage.
- **Prochaines étapes recommandées** : ajouter la persistance du choix épinglé/compact et propager les couleurs de thème vers les onglets New Tab déjà ouverts.

## [2026-11-19] — Première version fonctionnelle d’Azot
- **Correctif dépendance** : version inexistante `@ghostery/adblocker-electron@^1.36.0` remplacée par `^2.20.3`, version actuellement publiée du paquet Ghostery.
- **Correctif lancement Windows** : scripts npm rendus explicites (`node node_modules/electron/cli.js`) afin d’éviter qu’un éventuel `electron.exe` présent à la racine du projet ne masque le lanceur Electron installé.
- **Fichiers modifiés/créés** : `src/main/index.js`, `src/preload/index.js`, `src/renderer/index.html`, `src/renderer/style.css`, `src/renderer/renderer.js`, `CHANGELOG_CODEX.md`.
- **Cœur Electron** : fenêtre frameless/transparente, chrome sécurisé (`contextIsolation`, sandbox, absence de Node dans les renderers) et rendu web par `WebContentsView`. Les onglets supportent création, fermeture, sélection, déplacement par glisser-déposer, duplication, restauration et navigation (retour, suivant, rechargement, omnibox DuckDuckGo/URL).
- **Interface** : UI verre dépoli à variables CSS, contrôles de fenêtre, transitions GPU des onglets, raccourcis principaux, compteur Azot Shield, Theme Studio et gestionnaire d’extensions.
- **Personnalisation** : quatre thèmes inclus (Obsidian, Frost, Midnight, Pure Glass), réglages en direct, sauvegarde locale, import et export JSON.
- **Protection** : filtre local de requêtes publicitaires/trackers avec tentative d’activation Ghostery, liste/heuristiques Azot Guard et page d’avertissement, liste blanche par site persistante préparée dans le stockage local.
- **Extensions** : chargement de dossiers Chromium décompressés, activation/désactivation et persistance de leur état.
- **Validation** : vérification syntaxique Node réussie pour les trois scripts JavaScript. L’installation des dépendances n’a pas pu être exécutée dans cet environnement isolé (le binaire Electron n’est donc pas présent localement) ; elle reste disponible via `npm install` sur une machine ayant accès au registre npm.
- **Prochaines étapes recommandées** : ajouter une interface explicite de liste blanche par domaine et une source signée pour actualiser les listes de menaces; couvrir les flux Electron avec tests manuels et tests d’intégration sur chaque OS cible.

## [Initialisation] — Setup de l'environnement Azot
- **Statut** : Environnement prêt pour le développement.
- **Structure créée** :
  - `AGENTS.md` : Règles d'architecture, de design UI transparent/minimaliste et d'obligation de mise à jour de ce journal.
  - `docs/CAHIER_DES_CHARGES.md` : Spécifications fonctionnelles et techniques complètes du navigateur Azot.
  - `PROMPT_CODEX.md` : Prompt prêt à l'emploi pour lancer le développement avec Codex CLI.
  - `package.json` & squelette `src/` : Base technique Electron moderne (`WebContentsView`, TypeScript/JS).
- **Prochaines étapes pour Codex** :
  1. Implémenter le processus principal (`src/main/main.ts` ou `.js`) avec fenêtre transparente/frameless et gestion multi-onglets via `WebContentsView`.
  2. Construire l'interface verre dépoli (`src/renderer/`) avec animations fluides des onglets.
  3. Intégrer le studio de thèmes personnalisables avec sauvegarde JSON.
  4. Intégrer le bloqueur de publicités, le détecteur de sites malveillants et le chargeur d'extensions.
## [2026-11-19] — Installateur Windows autonome
- **Fichiers créés/modifiés** : `scripts/build-offline-installer.ps1`, `package.json`, `CHANGELOG_CODEX.md`.
- **Distribution** : ajout de `npm run dist:win:offline`, qui assemble le runtime Electron local et l’application dans un installateur `Azot-Setup-1.0.0-beta.exe` autonome. Il installe Azot dans `%LOCALAPPDATA%\\Azot`, crée un raccourci Bureau et démarre le navigateur.
- **Contrainte d’environnement** : le flux `electron-builder` standard reste configuré, mais n’a pas pu être installé ici car l’accès au registre npm est indisponible.
- **Prochaines étapes recommandées** : signer l’exécutable avec un certificat Windows avant diffusion publique et publier les sommes de contrôle du binaire.
- **UX installateur** : suppression de la fenêtre `cmd` ; l’installation finale est exécutée discrètement par PowerShell pendant que la barre de progression native IExpress indique l’extraction des fichiers.
- **Icônes Windows** : l’icône Azot est déclarée pour la fenêtre native, l’exécutable installé est renommé `Azot.exe` et l’installateur référence `build/icon.ico`.

## [2026-11-19] — Finalisation UX installateur Windows
- **Fichier modifié** : `scripts/build-offline-installer.ps1`, `CHANGELOG_CODEX.md`.
- **Installation** : une fenêtre « Installation d’Azot » et sa barre de progression restent visibles pendant la décompression de l’application dans le profil utilisateur.
- **Raccourci Bureau** : `Azot.ico` est embarquée avec l’application et utilisée explicitement par le raccourci Windows.
- **Prochaines étapes recommandées** : signer l’exécutable et vérifier l’installation sur un compte Windows vierge.

