# Install Recall

## Requirements

| Component | Minimum |
|---|---|
| Nextcloud | 31 (tested up to 35) |
| PHP | 8.1 |
| Database | MySQL/MariaDB 10.3, PostgreSQL 12 or SQLite |
| Browser | any current browser; iOS 15+/Android 10+ for the PWA |

Optional, only for imports: PHP `zip` and `sqlite3` extensions (standard in Nextcloud images), and the
`zstd` binary for Anki packages exported by Anki 2.1.50+ (`collection.anki21`).

## From the App Store

1. Open **Apps** in Nextcloud, category *Tools* or *Organization*.
2. Search for **Recall** and press **Download and enable**.
3. Open **Recall** from the app menu.

## Manual installation

```bash
cd /var/www/nextcloud/custom_apps
tar xzf recall-1.0.0.tar.gz
chown -R www-data:www-data recall
sudo -u www-data php /var/www/nextcloud/occ app:enable recall
sudo -u www-data php /var/www/nextcloud/occ upgrade
```

## Configuration

Settings are per user under **Recall → Settings**: reminder time, notifications, daily card limit, theme and
language, nickname, export and deletion of one's own data.

**Teachers and students** are decided by the administrator under **Recall → Verwaltung / Administration**
(the link is on *Administration settings → Recall*): teacher groups or accounts, student groups and what
students may do (create decks, import, share, play games, host a Live-Quiz, print quizzes). The default mode is
*managed*: only the people you name are teachers, and every permission is checked on the server. *Open* mode
lets every user declare themselves a teacher; use it only on a private instance.

### Reminder notifications

`CleanupJob` runs daily (removes decks deleted more than 30 days ago and stale Live-Quiz sessions). `ReminderJob` runs hourly. It sends at most one notification per user per day, only when cards are due
and the user has not reviewed that day. The time is stored in the user's settings and evaluated in the
user's timezone. No email is sent.

To run the job immediately:

```bash
sudo -u www-data php occ background-job:execute 'OCA\Recall\BackgroundJob\ReminderJob'
```

### Command line

```bash
sudo -u www-data php occ recall:status           # version, decks, cards, reviews, due today
sudo -u www-data php occ recall:status --purge <uid>   # delete all Recall data of a user
```

## Updates

Updates are installed through the App Store. Database migrations run automatically on `occ upgrade`.
Back up the database before a major upgrade:

```bash
sudo -u www-data php occ maintenance:mode --on
# upgrade
sudo -u www-data php occ maintenance:mode --off
```

## Uninstall

```bash
sudo -u www-data php occ app:remove recall
```

Removing the app keeps the tables; drop `oc_recall_*` manually if you want a full deletion.

## Troubleshooting

| Symptom | Fix |
|---|---|
| White page after activation | check `data/nextcloud.log`; the app needs PHP 8.1+ and Nextcloud 31+ |
| `.apkg` import says the package is compressed with zstd | install the `zstd` binary on the server, or export again from Anki with *Support older Anki versions* ticked |
| Notifications never arrive | run the background jobs (`occ background:cron`) and check that notifications are enabled in settings |
| Offline answers are not synced | open the app once while online; the queue flushes on reconnect |
