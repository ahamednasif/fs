alter policy self_only on public.fs_admin to authenticated
using (id=(select auth.uid()) and (select fs_private.email_verified()));
