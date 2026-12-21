-- Each transaction says which organization it is for:
--   SELECT set_config('app.organization_id', 'org-tilleul', true);
-- "true" ends the setting with the transaction, so the next user of the connection does not inherit it.
-- Without a setting, the condition is never true and every table looks empty.

CREATE FUNCTION current_organization_id() RETURNS text
  LANGUAGE sql STABLE
  RETURN nullif(current_setting('app.organization_id', true), '');

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON organizations TO app
  USING (id = current_organization_id())
  WITH CHECK (id = current_organization_id());

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON users TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON meetings TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

ALTER TABLE meeting_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON meeting_participants TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

ALTER TABLE meeting_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON meeting_shares TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());

ALTER TABLE turns ENABLE ROW LEVEL SECURITY;
CREATE POLICY same_organization ON turns TO app
  USING (organization_id = current_organization_id())
  WITH CHECK (organization_id = current_organization_id());
