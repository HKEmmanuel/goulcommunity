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

# Données de référence (rôles/permissions, catégories) : seeders idempotents,
# donc rejouables à chaque démarrage sans effet de bord.
if [ "${SEED_ON_BOOT:-false}" = "true" ]; then
    php artisan db:seed --force
fi

# Premier administrateur, uniquement si l'e-mail est fourni. La commande ne
# touche pas au mot de passe d'un compte existant.
if [ -n "${ADMIN_EMAIL:-}" ]; then
    if [ -n "${ADMIN_PASSWORD:-}" ]; then
        php artisan goul:create-admin "$ADMIN_EMAIL" \
            --password="$ADMIN_PASSWORD" \
            --first="${ADMIN_FIRST:-Admin}" \
            --last="${ADMIN_LAST:-GOULCOMMUNITY}"
    else
        php artisan goul:create-admin "$ADMIN_EMAIL" \
            --first="${ADMIN_FIRST:-Admin}" \
            --last="${ADMIN_LAST:-GOULCOMMUNITY}"
    fi
fi

# Les commandes ci-dessus tournent en root : on rend à www-data les dossiers que
# Laravel écrit à l'exécution (logs, cache, vues compilées, médias).
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
