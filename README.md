# Azot Browser v1.2.0

<img width="1600" height="672" alt="AZOT-1 1-BANNER" src="https://github.com/user-attachments/assets/1251ac90-ef1d-4b19-956a-77f4df3852c7" />
Azot est un navigateur de bureau pour Windows développé par Axel LEFEBVRE. Il associe une interface personnalisable à des onglets Chromium isolés, avec navigation privée en mémoire, historique local, extensions et blocage de requêtes indésirables. Le graphe RAM suit les processus du navigateur. Le mode Hibernation extrême décharge les onglets inactifs et les recharge à la sélection.
<img width="512" height="512" alt="azot-orbital" src="https://github.com/user-attachments/assets/d6463212-2cbf-4627-b89c-bb2489931fd9" />


## Fonctionnalités

- Onglets Chromium isolés, navigation privée en mémoire, historique local et prise en charge des extensions.
- Blocage natif des requêtes publicitaires et de suivi indésirables.
- Graphe RAM, veille des onglets et mode Hibernation extrême.
- Espaces de travail, vue scindée et palette de commandes `Ctrl+K`.
- Studio de thèmes avec presets JSON personnalisables.
- Azot Vault : coffre-fort local chiffré avec déverrouillage Windows Hello.

## Démarrer depuis les sources

Prérequis : **Node.js 22 LTS (22.12 ou ultérieur)**.

```powershell
npm install
npm start
```

Pour une installation reproductible avec le fichier de verrouillage :

```powershell
npm ci
npm start
```

## Compiler pour Windows

La commande suivante génère les deux exécutables dans `dist/` :

```powershell
npm run dist
```

Fichiers produits :

- `dist/Azot-1.2.0-Portable.exe`
- `dist/Azot-1.2.0-Setup.exe`

Pour régénérer les icônes Windows depuis l’illustration source :

```powershell
npm run icons
```

<img width="500" height="500" alt="azot-logo" src="https://github.com/user-attachments/assets/66d02e2a-75e0-482b-9963-711eb3cd0a05" />

## Identité et signature

- Exécutable : `Azot.exe`
- Éditeur : `Axel LEFEBVRE`
- Identifiant Windows : `com.axellefebvre.azot`
- Signature electron-builder : variables `CSC_LINK` et `CSC_KEY_PASSWORD`

## Licence

Azot est distribué sous licence **MIT**. Les notices associées aux composants sont disponibles dans `src/renderer/`.
