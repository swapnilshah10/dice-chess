-- Where games start and where players stop. Read only. A game counts as abandoned after 2 hours without activity.
\echo 'Last 30 days, by source and level'
SELECT source, variant, COALESCE(bot, 'friend') AS opponent, count(*) AS started,
       count(*) FILTER (WHERE moves > 0) AS moved, count(*) FILTER (WHERE finished) AS finished,
       round(100.0 * count(*) FILTER (WHERE finished) / count(*)) AS finished_pct,
       count(*) FILTER (WHERE won) AS won,
       percentile_cont(0.5) WITHIN GROUP (ORDER BY moves) FILTER (WHERE NOT finished AND updated_at < now() - interval '2 hours') AS median_move_when_abandoned
FROM plays WHERE started_at > now() - interval '30 days' AND NOT daily GROUP BY 1, 2, 3 ORDER BY started DESC;

\echo 'First computer game of each player'
SELECT source, bot, count(*) AS players, round(100.0 * avg(finished::int)) AS finished_pct, round(100.0 * avg(COALESCE(won, false)::int)) AS won_pct
FROM (SELECT DISTINCT ON (pid) * FROM plays WHERE pid IS NOT NULL AND bot IS NOT NULL ORDER BY pid, started_at) f GROUP BY 1, 2 ORDER BY players DESC;

\echo 'Players seen on a later day (IST), by source of their first game'
SELECT f.source, count(*) AS players, count(*) FILTER (WHERE l.days > 1) AS came_back
FROM (SELECT DISTINCT ON (pid) pid, source FROM plays WHERE pid IS NOT NULL ORDER BY pid, started_at) f
JOIN (SELECT pid, count(DISTINCT (started_at AT TIME ZONE 'Asia/Kolkata')::date) AS days FROM plays GROUP BY pid) l USING (pid) GROUP BY 1 ORDER BY players DESC;
