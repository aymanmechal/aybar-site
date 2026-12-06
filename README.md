# aybar-site

Site de présentation d'[AyBar](https://github.com/aymanmechal/AyBar), en ligne sur https://aymanmechal.github.io/aybar-site/

HTML, CSS et JavaScript sans framework ni étape de build. Le seul appel réseau est l'API publique de GitHub : dernière version (lien direct vers l'installeur) et notes des dernières versions.

Pour l'ouvrir en local : `python3 -m http.server` dans ce dossier, puis http://localhost:8000.

Les captures viennent de l'app en mode simulé (`AYBAR_FAKE=1`, données fictives), prises à l'échelle 2 (`--force-device-scale-factor=2`) et en 1x, en webp sans perte. Elles sont en contraste inverse : la barre sombre sur le site clair, la barre claire sur le site sombre (fichiers nommés d'après le thème d'AyBar). Polices sous licence SIL OFL (voir `fonts/`), icônes Phosphor (MIT).
