# Matchbox

Riftbound match tracker for iPhone, styled after Longbox. No computer has to stay on.

| File | What it does |
| --- | --- |
| `index.html`, `app.css`, `app.js` | The app |
| `sw.js` | Lets it open with no signal |
| `config.json` | Which EloShowdown players and which countries or cities to follow |
| `scripts/build-data.mjs` | Once a day, reads official results and events from EloShowdown |
| `.github/workflows/update.yml` | Runs that script and publishes the site |

Card prices come from Longbox's daily file, so the `longbox` site has to stay up.

## Set up once

1. In Settings, then Pages, set Source to **GitHub Actions**.
2. In Actions, open "Update events and publish" and press Run workflow.
3. On the iPhone, open the address in Safari, tap Share, then Add to Home Screen.

## Share it with friends

Friends open the same address and add it to their Home Screen. Their decks and matches stay on their own phone.

To load a friend's official results, edit `config.json` and add their player name, exactly as EloShowdown shows it:

```
"players": [73073, "Friend Name", "Another Friend"],
```

They appear after the next daily update, or right away if you run "Update events and publish" in Actions. Delete a name to remove that person's results. Set `"people"` to `false` to leave out opponents' names.

About five players fit in one daily update under EloShowdown's free limit. Past that, players take turns. A free key from EloShowdown, saved as a repository secret named `ELO_KEY`, raises the limit.

## Undo

- In the app: deleting a match or deck shows an Undo button. Restore loads an older backup.
- On GitHub: each change can be reverted. Deleting the repository takes the site down.

Matchbox was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
