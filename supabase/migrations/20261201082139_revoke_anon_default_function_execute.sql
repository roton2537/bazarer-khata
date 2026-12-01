-- New public RPCs created by the postgres migration owner must not be callable by unauthenticated clients by default.
-- Existing explicitly granted invite-preview endpoints remain unchanged.
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon;
