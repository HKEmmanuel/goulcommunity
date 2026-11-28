#!/usr/bin/env sh
# Démarrage de l'API en production.
#
# - écoute sur le port fourni par l'hébergeur (Render : $PORT, 10000 par défaut) ;
# - applique les migrations (idempotentes) ;
# - ne met PAS les routes en cache : routes/api.php contient une closure (/health).

set -e

PORT="${PORT:-10000}"

sed -i "s/Listen 80/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/:80>/:${PORT}>/" /etc/apache2/sites-available/000-default.conf

php artisan storage:link || true
php artisan config:cache
php artisan migrate --force

# Les commandes ci-dessus tournent en root : on rend à www-data les dossiers que
# Laravel écrit à l'exécution (logs, cache, vues compilées, médias).
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
