# Azot Browser 1.1

<img width="1600" height="672" alt="AZOT-1 1-BANNER" src="https://github.com/user-attachments/assets/0597e837-4e06-4b7b-a47e-5dfa0919ca5b" />


Azot est un navigateur de bureau pour Windows développé par Axel LEFEBVRE. Il associe une interface personnalisable à des onglets Chromium isolés, avec navigation privée en mémoire, historique local, extensions et blocage de requêtes indésirables. Le graphe RAM suit les processus du navigateur. Le mode Hibernation extrême décharge les onglets inactifs et les recharge à la sélection.

## Démarrer depuis les sources

Sur Windows x64, installer Node.js 22 LTS (22.12 ou ultérieur) avec npm. Ouvrir PowerShell dans le dossier contenant `package.json`.

```powershell
npm install
npm start
```

Le premier téléchargement des dépendances nécessite un accès au registre npm et aux distributions Electron. Pour reproduire les versions du fichier de verrouillage, utiliser `npm ci`.

## Compiler pour Windows

```powershell
npm run dist
```

electron-builder prépare dans `dist/` les deux distributions x64. La première compilation télécharge également les outils NSIS depuis les distributions d’electron-builder.

| Fichier | Usage |
| --- | --- |
| `Azot-1.1.0-Portable.exe` | Lancer Azot sans installation. Le profil de navigation utilise le dossier de données de l’utilisateur. |
| `Azot-1.1.0-Setup.exe` | Choisir le dossier d’installation. L’assistant crée les raccourcis Bureau et Démarrer et enregistre le désinstalleur dans les applications installées. |

Le logo source se trouve dans `assets/azot-orbital.png`. Après une modification de ce logo, exécuter `npm run icons` sous Windows pour régénérer `build/icon.ico`. Les fenêtres et les ressources Windows utilisent cette icône.

## Identité et signature

La distribution contient `Azot.exe` avec le produit Azot, la société Axel LEFEBVRE et l’identifiant Windows `com.axellefebvre.azot`. En développement, `npm start` utilise le binaire générique `electron.exe`. Le Gestionnaire des tâches peut afficher son nom dans la vue Détails.

La compilation sans certificat écrit les propriétés de version. Pour signer les exécutables et le désinstalleur avec Authenticode, définir `CSC_LINK` vers un fichier PFX et fournir `CSC_KEY_PASSWORD` dans l’environnement de compilation. Conserver les secrets dans le gestionnaire de secrets local ou CI. Le nom du certificat doit correspondre à Axel LEFEBVRE. La confiance affichée par Windows dépend de la chaîne du certificat ; un certificat auto-signé nécessite que la machine lui fasse confiance.

## Licence

Le code est distribué sous licence MIT. Les polices et icônes de l’interface conservent leurs notices dans `src/renderer/`.
