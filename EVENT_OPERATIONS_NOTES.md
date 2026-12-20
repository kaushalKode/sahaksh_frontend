# Event operations integration notes

- The server's current `/auth/me` response does not include event duty grants, and the event-admin list is Owner-only. A server-authoritative self-duty field or endpoint is needed before navigation can reliably show only a staff member's granted actions. The API remains the authority on every request.
- The approved-organization list can be denied to attendee-creation staff by the event-scoped route guard. The workspace permits an approved organization ID as a fallback; the attendee endpoint validates it.
- The event-day display controls affect only the dedicated event-day endpoint, not other public endpoints. Judge results are rendered only when returned by that endpoint.
- Remaining work includes the complete judge/participant dispute workflow, full Owner task editing, a review of duty-specific actions across older administrative screens, and integration tests against the backend. The local frontend API contract also still needs a complete reconciliation against the backend contract.
