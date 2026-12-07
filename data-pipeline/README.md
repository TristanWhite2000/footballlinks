# Football Links data pipeline

Builds ../data.json from Wikipedia and Wikidata (no paid sources).

Run in order: resolve.py, fetch1.py, fetch2.py, parse.py, honours.py, canon.py, coaches.py, fetch3.py, coach_ten.py, finalize.py, then post.py (merges Champions League/European Cup and Europa League/UEFA Cup). Copy the resulting data.json over ../data.json.

When to refresh
- Weekly during the season (manager sackings and appointments).
- After the January and summer transfer windows close (player moves).
- Wikipedia infoboxes are volunteer-edited, so gaps happen. The in-game challenge feature (look it up on Wikipedia, then agree or overrule) covers these.

Rules applied: head coach only (not assistants), senior national-team caps only, honours must be wins (no runners-up, no youth, no team-of-the-year), a manager link needs at least 60 days of overlap with the player's club spell.
