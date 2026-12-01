# Tint A Window — Resend DNS setup

Domain: tintawindow.co.nz

## Where to add

Use the existing authoritative DNS management account serving ns1.nsserver.net.nz, ns2.nsserver.net.nz and ns3.nsserver.net.nz. The provider account has not been inspected; confirm the domain is present in the account before editing. Domainz is a likely starting point based on the nameserver infrastructure, not a confirmed account login. These records belong in the domain DNS zone, not in Sanity or the website environment file.

## Exact records from the configured Resend account

| Type | Host / Name | Value / Target | TTL | Purpose |
|---|---|---|---|---|
| TXT | resend._domainkey | p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQC075h8S1Z09htd/VjN+JVCucaGvNjK5qwvnnYpJL83+uNiA/N8bXcYLYdR4K0GphEHiXJQkYA2UlHXvMfbDI1dXFpiTiEp1hupsUtdyFOvYz93ND8xtWG7ukWFNvj2RRJL+JbmQUYhU4g4rkP+sx2h66qR+9F8k8ksCTr6Wz3OuwIDAQAB | Auto | DKIM |
| CNAME | rsend | rsend-apne1.forge.rmta.net | Auto | SPF |
| CNAME | send | send.forge.rmta.net | Auto | SPF |

If the panel automatically appends tintawindow.co.nz, enter only the Host / Name above. If it requires a full name, use resend._domainkey.tintawindow.co.nz, rsend.tintawindow.co.nz and send.tintawindow.co.nz respectively. Paste the TXT value as one complete line. Use Auto TTL or 3600 seconds if a numeric TTL is required. CNAME records do not have an MX priority.

## Steps

1. Sign in to the existing domain/DNS provider account.
2. Select tintawindow.co.nz and open its DNS Management or Edit DNS section.
3. Add the three records above. Preserve existing website and mail records; do not change nameservers.
4. Save/apply the DNS zone changes.
5. In https://resend.com/domains open tintawindow.co.nz and click Verify DNS records (the label may vary).
6. Wait until the domain status is Verified.
7. Notify Codex that DNS is saved, so it can recheck DNS, send one labeled test to the configured RESEND_TO_EMAIL recipients and retrieve the delivery event.

## Current check

Checked: 2026-12-01T08:26:49.857Z. Resend domain status: pending. All three required names returned NXDOMAIN in public DNS. Verification was re-requested; no successful test send or delivery is claimed.

No DNS records or sender addresses were changed by Codex. These are public DNS verification records, not API credentials. Official verification guidance: https://resend.com/docs/dashboard/domains/introduction
