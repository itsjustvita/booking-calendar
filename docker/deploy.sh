#!/bin/sh
# Läuft auf dem Server: holt den gewünschten Stand, baut das Image und startet die App neu.
#
# Der Schlüssel der GitHub Actions darf dort nichts anderes als dieses Skript starten. Dafür sorgt die Zeile in
# ~deploy/.ssh/authorized_keys:  restrict,command="<Ordner der App>/docker/deploy.sh" ssh-ed25519 …
# Den getesteten Commit nennt der Aufruf. Ohne Angabe, also von Hand, ist es der neueste von main.
set -eu

deploy() {
    cd "$(dirname "$0")/.."
    git fetch --quiet origin main

    commit="${SSH_ORIGINAL_COMMAND:-$(git rev-parse origin/main)}"
    if ! expr "$commit" : '[0-9a-f]\{40\}$' > /dev/null || ! git merge-base --is-ancestor "$commit" origin/main; then
        echo "Das ist kein Commit von main." >&2
        exit 1
    fi
    git reset --quiet --hard "$commit"

    docker compose -f docker-compose.prod.yml build --pull

    # Eine Kopie der Datenbank, bevor die neue Fassung sie verändert. Die letzten 14 bleiben.
    docker compose -f docker-compose.prod.yml run --rm --no-deps --no-TTY --entrypoint sh app -ec '
        if [ -s "$DB_DATABASE" ]; then
            mkdir -p storage/app/sicherungen
            sqlite3 "$DB_DATABASE" ".backup storage/app/sicherungen/$(date +%Y%m%d-%H%M%S).sqlite"
            ls -1t storage/app/sicherungen/*.sqlite | tail -n +15 | xargs -r rm --
        fi' < /dev/null

    # Die Laufprüfung des Containers merkt nicht, wenn der App-Schlüssel oder die Datenbank fehlt. Die Anmeldeseite braucht beides.
    # Die Läufe auf GitHub sind öffentlich, deshalb stehen die Meldungen der App selbst nur auf dem Server.
    if ! docker compose -f docker-compose.prod.yml up --detach --wait --wait-timeout 120 \
        || ! docker compose -f docker-compose.prod.yml exec -T app curl -fs -o /dev/null http://localhost/login; then
        echo "Die App läuft nicht richtig. Den Grund zeigt auf dem Server: docker compose -f docker-compose.prod.yml logs" >&2
        exit 1
    fi
    docker image prune --force
    echo "Online ist jetzt $commit."
}

# Als Funktion, damit die Shell das Skript ganz gelesen hat, bevor git es durch eine neue Fassung ersetzt.
deploy
exit
