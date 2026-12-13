# Google-only authentication candidate (not active)

These files are not imported by app routes, the app's AuthProvider, or services.
There is no environment variable that exposes them. The existing /login and
/register routes and password sign-in remain in service.

The working preview lives on `feat/google-only-auth`. Use that branch as a
reference for wiring these changes after confirming that the retained office
and admin accounts can sign in to the same Madar account with Google, and after
verifying the matching backend policy and agreeing on the cutover. Do not
replace the shared AuthContext in isolation: all app consumers need to use the
same context instance, and frontend and backend rollout must be coordinated.
