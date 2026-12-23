# Guide de Déploiement Docker sur Proxmox

Ce guide vous permet de déployer facilement **ArchDoc** dans un conteneur Docker hébergé sur une VM ou un conteneur LXC Proxmox.

---

## 1. Prérequis sur Proxmox
1. Avoir un serveur Proxmox (LXC ou VM Debian/Ubuntu) avec **Docker** et **Docker Compose** installés.
2. Cloner ou copier le projet ArchDoc sur votre serveur Proxmox (par exemple dans `/opt/archdoc`).

---

## 2. Lancement rapide avec Docker Compose

Placez-vous dans le dossier du projet contenant `docker-compose.yml` et lancez :

```bash
docker compose up -d --build
```

L'application est immédiatement accessible sur le port **`3000`** de votre serveur Proxmox (ex: `http://<IP_PROXMOX_OU_CONTAINER>:3000`).

---

## 3. Persistance des Données (Stockage Docker / Proxmox)

Le fichier `docker-compose.yml` configure automatiquement un volume nommé `archdoc_data` monté sur `/app/data`. 
Si vous préférez pointer vers un dossier spécifique de votre hôte Proxmox (par exemple un partage NFS ou un disque ZFS monté dans `/mnt/pve/stockage`), modifiez le volume dans `docker-compose.yml` :

```yaml
volumes:
  - /mnt/pve/stockage/archdoc/data:/app/data
```

Ainsi, toute l'arborescence physique (`data/uploads/...`), la base de données SQLite (`archdoc.db`) et les logos de personnalisation restent intacts et indépendants du cycle de vie du conteneur Docker.

---

## 4. Commandes Utiles

- **Voir les logs en temps réel :**
  ```bash
  docker compose logs -f
  ```
- **Mettre à jour l'application :**
  ```bash
  git pull
  docker compose up -d --build
  ```
- **Arrêter l'application :**
  ```bash
  docker compose stop
  ```
