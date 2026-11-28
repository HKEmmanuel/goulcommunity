#!/usr/bin/env sh
# Démarrage de l'API en production.
#
# - écoute sur le port fourni par l'hébergeur (Render : $PORT, 10000 par défaut) ;
# - applique les migrations (idempotent) ;
# - ne met PAS les routes en cache : routes/api.php contient une closure (/health).

set -e

PORT="${PORT:-10000}"

sed -i "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/:80>/:${PORT}>/" /etc/apache2/sites-available/000-default.conf

php artisan storage:link || true
php artisan config:cache

# Les migrations sont rejouées à chaque démarrage : sans danger, elles sont
# idempotentes et c'est ce qui garantit un schéma à jour après un déploiement.
php artisan migrate --force

exec apache2-foreground
