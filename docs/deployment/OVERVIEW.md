# Déploiement web : vue d'ensemble

Bestiora Azur peut être joué sur PC, dans un navigateur mobile ou hors ligne sur iPhone. La version web est ouverte à toute personne qui a le lien.

```text
PC                                       GitHub                    iPhone
--                                       ------                    ------
git push ------------------------------> Actions Pages
                                          build-web -> _site/
                                          GitHub Pages ------------> Safari / écran d'accueil
```

## Utilisation au quotidien

| Besoin | Action |
|---|---|
| Jouer sur PC | `npm start` |
| Tester sur iPhone sur le même Wi-Fi | `npm run web`, puis ouvrir l'adresse affichée dans Safari |
| Publier une nouvelle version | `git push` sur `main` |
| Repartir de zéro sur un appareil | Écran titre > TOUT EFFACER |

Installer sur iPhone : Safari > adresse du site > Partager > « Sur l'écran d'accueil ». Jouer depuis l'icône plutôt que depuis Safari : leurs sauvegardes sont séparées.
