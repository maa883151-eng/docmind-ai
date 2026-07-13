export type Doc = {
  id: string;
  title: string;
  content: string;
};

// Built-in demo knowledge base (a fictional product's docs) so the app is
// immediately useful with zero setup. Runtime-added docs are appended in memory.
export const seedDocuments: Doc[] = [
  {
    id: "pricing",
    title: "Pricing & Plans",
    content: `Orbit has three plans. Starter is free forever for up to 3 projects and 1 seat.
Team is $29/month per seat, billed monthly or annually (annual saves 20%), and includes
unlimited projects, 90-day history, and priority support. Enterprise is custom-priced and
adds SSO, audit logs, a dedicated Slack channel, and a 99.9% uptime SLA. All paid plans
include a 14-day free trial, no credit card required. Downgrading takes effect at the end
of the current billing cycle; upgrading is prorated immediately.`,
  },
  {
    id: "auth",
    title: "Authentication & SSO",
    content: `Orbit supports email/password login, Google OAuth, and GitHub OAuth on every plan.
Enterprise customers can enable SAML-based SSO through Okta, Azure AD, or Google Workspace.
Session tokens expire after 30 days of inactivity. Two-factor authentication (TOTP) can be
enabled per-user in Account Settings > Security, and enforced org-wide by an admin on Team
and Enterprise plans.`,
  },
  {
    id: "api",
    title: "API & Rate Limits",
    content: `The Orbit REST API is available at api.orbit.example/v1. Requests are authenticated with
a Bearer API key generated in Settings > Developer. Starter plans are limited to 60 requests
per minute; Team plans get 600 requests per minute; Enterprise limits are negotiated. All
list endpoints are paginated with a "cursor" query parameter and return a "next_cursor" field
when more results are available. Webhooks can be registered for project.created,
task.completed, and member.invited events.`,
  },
  {
    id: "billing",
    title: "Billing & Invoices",
    content: `Invoices are generated on the first of each month and emailed to the billing contact.
Orbit accepts all major credit cards and, on annual Enterprise contracts, wire transfer or ACH.
Failed payments retry three times over seven days before the workspace is downgraded to
Starter (data is never deleted). Past invoices are available as PDF downloads from
Settings > Billing > Invoice History. Refunds are issued at Orbit's discretion for
annual plans cancelled within the first 30 days.`,
  },
  {
    id: "data",
    title: "Data Export & Retention",
    content: `Workspace data can be exported at any time as CSV or JSON from Settings > Data Export.
Exports include projects, tasks, comments, and member lists, but not uploaded file
attachments (those must be downloaded individually). Deleted projects are retained for 30
days in a recoverable trash before permanent deletion. Enterprise customers can request a
full data export via support for compliance purposes.`,
  },
];
