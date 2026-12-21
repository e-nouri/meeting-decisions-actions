-- The API gets only the id of the user. It must find the organization before row-level security shows anything.
CREATE FUNCTION organization_of_user(user_id text) RETURNS text
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
  AS $$ SELECT organization_id FROM public.users WHERE id = user_id $$;

REVOKE EXECUTE ON FUNCTION organization_of_user(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION organization_of_user(text) TO app;
