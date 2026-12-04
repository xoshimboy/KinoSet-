delete from movie_parts where movie_id in (select id from movies where poster_url is null or poster_url not like '%storage/v1%');
delete from click_stats where movie_id in (select id from movies where poster_url is null or poster_url not like '%storage/v1%');
delete from watch_log where movie_id in (select id from movies where poster_url is null or poster_url not like '%storage/v1%');
delete from movies where poster_url is null or poster_url not like '%storage/v1%';