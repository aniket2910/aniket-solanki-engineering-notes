# The daily backup job: the same Postgres tools as the database, plus one script.
FROM pgvector/pgvector:pg16
COPY daily.sh /daily.sh
ENTRYPOINT ["/bin/sh", "/daily.sh"]
