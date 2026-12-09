---
title: "Credential Access - CRTO Lab Write-up"
date: 2026-12-06
category: "CRTO"
nav_title: "Credential Access Challenge"
nav_order: 1
tags: [CRTO, Kerberoasting, Active Directory, OPSEC]
excerpt: "A walk-through of the Credential Access tactic and an OPSEC-safe Kerberoasting challenge against a Contoso service account, completed as part of Zero-Point Security's Red Team Ops (CRTO) course."
status: published
---

A walk-through of the **Credential Access** tactic and an OPSEC-safe Kerberoasting challenge against a Contoso service account, completed as part of Zero-Point Security's **Red Team Ops (CRTO)** course.

<details class="section-dropdown" id="overview">
<summary><span>Overview</span><span class="dropdown-icon">+</span></summary>
<div class="section-dropdown-content">
<p>Credential Access (MITRE ATT&amp;CK tactic TA0006) covers the theft of authentication material - usernames, plaintext passwords, password hashes, and Kerberos tickets. For a red team it is one of the highest-leverage tactics: logging in with legitimate credentials is quieter and more reliable than exploiting a vulnerability, and the material recovered feeds directly into lateral movement, persistence, and privilege escalation.</p>
<p>The techniques split cleanly by the privilege they require, and knowing which tier you're in dictates what's reachable:</p>
<ul>
<li><strong>Standard domain user</strong> - no local admin needed: Kerberoasting and AS-REP roasting (both yield offline-crackable hashes), and reading the current user's own browser-saved and Credential Manager secrets.</li>
<li><strong>Local administrator / SYSTEM</strong> - the host's secret stores open up: LSASS memory, the SAM database, LSA secrets, and cached domain credentials.</li>
<li><strong>Domain Admin</strong> - domain-wide extraction such as DCSync (covered under Domain Dominance rather than here).</li>
</ul>
<p>The challenge in this chapter sits in the first tier: recover a service account credential as an ordinary user, without tripping detection.</p>
<p><strong>Techniques covered</strong></p>
<table>
<thead><tr><th>Technique</th><th>MITRE ID</th><th>Privilege</th><th>Primary tool</th></tr></thead>
<tbody>
<tr><td>Credentials from web browsers</td><td>T1555.003</td><td>Medium (user)</td><td>SharpChrome</td></tr>
<tr><td>Windows Credential Manager</td><td>T1555.004</td><td>Medium (user)</td><td>SharpDPAPI</td></tr>
<tr><td>LSASS memory</td><td>T1003.001</td><td>Local admin / SYSTEM</td><td>Mimikatz (sekurlsa::logonpasswords, ekeys)</td></tr>
<tr><td>Security Account Manager (SAM)</td><td>T1003.002</td><td>Local admin / SYSTEM</td><td>Mimikatz (lsadump::sam)</td></tr>
<tr><td>LSA secrets</td><td>T1003.004</td><td>Local admin / SYSTEM</td><td>Mimikatz (lsadump::secrets)</td></tr>
<tr><td>Cached domain credentials</td><td>T1003.005</td><td>Local admin / SYSTEM</td><td>Mimikatz (lsadump::cache) → hashcat 2100</td></tr>
<tr><td>Kerberoasting</td><td>T1558.003</td><td>Standard user</td><td>Rubeus kerberoast → hashcat 13100</td></tr>
<tr><td>AS-REP roasting</td><td>T1558.004</td><td>Standard user</td><td>Rubeus asreproast → hashcat 18200</td></tr>
</tbody>
</table>
<p>Two practical notes that run through all of them. First, on-host extraction (LSASS, SAM, LSA secrets, cache) is loud - touching LSASS in particular is caught by kernel callbacks (Sysmon event 10, a handle to lsass.exe with GrantedAccess 0x1010), so it's avoided where a quieter route exists. Dumping tickets from memory via LSA APIs is far safer than reading LSASS directly, because it never opens a handle to the process. Second, computer accounts can't be Kerberoasted usefully - their passwords are 128 characters and auto-rotated; the attack only pays off against human-created service accounts with weak, static passwords.</p>
</div>
</details>

## The challenge: objective & approach

**Objective:** recover a Kerberoastable hash for the service account `mssql_svc`, in an OPSEC-safe way, from a standard-user foothold (`CONTOSO\pchilds`).

<figure><img src="../assets/img/crto-credential-access/01-challenge-foothold.png" alt="Zero Point Security Credential Access challenge brief beside the Cobalt Strike client showing a Beacon running as pchilds on LON-WKSTN-1" loading="lazy"><figcaption>Figure 1. The challenge brief and the starting foothold - a Beacon running as CONTOSO\pchilds on LON-WKSTN-1.</figcaption></figure>

The naive approach - point Rubeus at the domain and roast every account with an SPN - works, but it is exactly what the challenge is testing against. Mass roasting fires a service-ticket request (Kerberos event 4769) for every Service Principal Name (SPN) in the domain, including any honeypot SPNs a defender has planted specifically to catch this behaviour.

The safe approach is two-staged:

1. **Enumerate over LDAP first.** Listing Kerberoastable accounts via LDAP requests no tickets and generates no 4769 events - it's reconnaissance, not attack.
2. **Inspect the list, then roast one named target.** Eyeball the results for decoys, then request a ticket for only the legitimate account.

## Execution

**Step 1: LDAP triage.** From the `pchilds` beacon, enumerate enabled user accounts that have an SPN set, excluding `krbtgt`:

```
ldapsearch (&(samAccountType=805306368)(servicePrincipalName=*)(!samAccountName=krbtgt)(!(UserAccountControl:1.2.840.113556.1.4.803:=2))) --attributes name,sAMAccountName,servicePrincipalName
```

<figure><img src="../assets/img/crto-credential-access/02-ldapsearch-command.png" alt="Cobalt Strike Beacon issuing the scoped ldapsearch query, tagged with MITRE technique IDs" loading="lazy"><figcaption>Figure 2. Issuing the scoped ldapsearch query from the pchilds Beacon - LDAP enumeration only, with no Kerberos tickets requested.</figcaption></figure>

The filter is deliberately surgical: `samAccountType=805306368` selects user (not computer) accounts, `servicePrincipalName=*` requires an SPN, and the `UserAccountControl:...:=2` clause excludes disabled accounts. It returned two candidates:

| Account | SPN |
|---|---|
| `mssql_svc` | MSSQLSvc/lon-db-1.contoso.com:1433 |
| `crobin` | HoneySvc/lon-pooh-1.contoso.com |

<figure><img src="../assets/img/crto-credential-access/03-ldapsearch-results.png" alt="ldapsearch output listing mssql_svc with an MSSQLSvc SPN and crobin with a HoneySvc SPN" loading="lazy"><figcaption>Figure 3. The two accounts returned - the real mssql_svc (MSSQLSvc SPN) and crobin, whose HoneySvc SPN on lon-pooh-1 marks it as a honeypot.</figcaption></figure>

**Step 2: targeted roast.** Having identified the real target, request a ticket for only that account:

```
execute-assembly C:\Tools\Rubeus\Rubeus\bin\Release\Rubeus.exe kerberoast /user:mssql_svc /nowrap
```

<figure><img src="../assets/img/crto-credential-access/04-rubeus-command.png" alt="Rubeus kerberoast run through execute-assembly, scoped to the mssql_svc user" loading="lazy"><figcaption>Figure 4. Roasting only the confirmed target with /user:mssql_svc, so a single service-ticket request is generated.</figcaption></figure>

Rubeus returned a single `$krb5tgs$23$...` hash. The `$23$` marks RC4 encryption (etype 23) - `mssql_svc`'s Supported ETypes was `RC4_HMAC_DEFAULT`, so no downgrade trick was needed. That hash is crackable offline with hashcat mode 13100. Submitting it to the challenge returned "Hash appears valid."

<figure><img src="../assets/img/crto-credential-access/05-rubeus-hash-output.png" alt="Rubeus output showing one kerberoastable user, RC4_HMAC_DEFAULT supported etypes, and the krb5tgs hash" loading="lazy"><figcaption>Figure 5. Rubeus returns a single etype 23 (RC4) hash for mssql_svc - its Supported ETypes is RC4_HMAC_DEFAULT, so no downgrade was needed.</figcaption></figure>
<figure><img src="../assets/img/crto-credential-access/06-hash-validated.png" alt="Challenge page confirming the submitted hash is valid" loading="lazy"><figcaption>Figure 6. The submitted hash accepted by the challenge - “Hash appears valid.”</figcaption></figure>

## The honeypot that was avoided

The second account from the LDAP triage, `crobin`, was a honeypot - and spotting it was the real point of the challenge. Three tells gave it away:

- The SPN service class was `HoneySvc`, not a real service like MSSQLSvc, HTTP, or CIFS.
- It was registered on a host named `lon-pooh-1` - the Winnie-the-Pooh naming (`crobin` = Christopher Robin) is classic decoy flavour.
- There is no legitimate reason for any client to request a ticket for that SPN.

That last point is what makes a honeypot SPN such a high-fidelity trap. A defender plants a service account with an SPN that backs no real service, so a Kerberos service-ticket request (event 4769) for it has no innocent explanation - it almost certainly means someone is Kerberoasting. A tool that enumerates and roasts every SPN in the domain requests a ticket for the decoy and lights up the alert instantly.

Because the attack here was scoped with `/user:mssql_svc`, exactly one 4769 was generated, for a legitimate service - and the honeypot was never touched.

## Detection & OPSEC

| Signal | What a defender sees | How this run stayed quiet |
|---|---|---|
| Event 4769 | A service-ticket request per roasted SPN; a burst from one user is a red flag | A single request, for one legitimate SPN |
| Honeypot SPN | A 4769 for a service that backs nothing - near-certain malicious intent | LDAP-triaged first; decoy identified and never requested |
| RC4 downgrade | `$krb5tgs$23$` requests on an AES-capable domain stand out | Target was RC4-only, so RC4 was legitimate here - no forced downgrade |
| LDAP enumeration | Noisy only if excessive | One narrow query; no tickets, no 4769s |

The transferable workflow: enumerate Kerberoastable accounts over LDAP (which requests no tickets), triage the results for honeypots, then roast only confirmed targets. Blind, domain-wide roasting is both loud and honeypot-blind - it trades a few seconds of convenience for a high-confidence alert on the defender's console.

## Key takeaways

- **Reconnaissance and attack are separate steps.** LDAP tells you what exists without generating a single service-ticket event; save the noisy action for a confirmed target.
- **Honeypot SPNs are a common, cheap defensive control.** Read every account before roasting - odd service classes (`HoneySvc`), bait hostnames, and SPNs that back no real service are the tells.
- **Scope the tool.** `/user:<target>` turns a domain-wide sweep into a single, explainable request.
- **Encryption type is an indicator.** RC4 (`$23$`) requests on a modern, AES-capable domain can themselves draw attention; here RC4 was the account's own configuration, so it didn't stand out.
- **Credential access is a means, not an end.** The recovered `mssql_svc` password is the input to the next move - authenticating to the SQL host and continuing the chain.
