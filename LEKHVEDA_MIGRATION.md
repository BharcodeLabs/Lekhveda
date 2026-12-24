# Lekhveda migration notes

Lekhveda is based on DiceCodes Free GST Billing Software (MIT License).
The original upstream LICENSE file is retained without modification.
Upstream copyright and permission notices must remain in redistributed
copies and substantial portions of the software.

## Deployment status

This import is the application-source migration only. The upstream app
uses a local Express server and filesystem-backed JSON storage. It is
not yet a Vercel multi-user deployment. Do not enter production or
customer accounting data until the cloud API, tenant isolation,
authentication, authorization, and persistence migration is complete
and tested.

## Lekhveda target

- Frontend: React + Vite (upstream application)
- Hosting target: Vercel
- Persistence constraint: no external database; evaluate private GitHub
  repository-backed storage through server-side API routes only
- Roles planned: Owner, Admin, Staff, Viewer
- Support: Bharcodelabs@outlook.in
