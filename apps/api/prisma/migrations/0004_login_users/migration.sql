-- The login shows the users of all the organizations, before the application knows the organization.
-- Row-level security hides them, so this function reads them as the owner of the tables.
-- It gives only what the login shows: no email and no role.
CREATE FUNCTION login_users() RETURNS TABLE (id text, name text, title text, organization text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$
    SELECT users.id, users.name, users.title, organizations.name
    FROM public.users
    JOIN public.organizations ON organizations.id = users.organization_id
    ORDER BY organizations.name, users.name
  $$;

REVOKE EXECUTE ON FUNCTION login_users() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION login_users() TO app;
