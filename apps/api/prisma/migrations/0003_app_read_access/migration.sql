-- The application only reads these tables. The data is loaded by their owner.
GRANT USAGE ON SCHEMA public TO app;
GRANT SELECT ON organizations, users, meetings, meeting_participants, meeting_shares, turns TO app;
