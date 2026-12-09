---
title: "CRTP: My Exam Experience and the Attack Path That Got Me There"
date: 2026-11-15
category: "CRTP"
nav_title: "Exam experience"
nav_order: 1
tags: [CRTP, Active Directory, Red Team, Kerberos]
excerpt: "How I passed the CRTP (Certified Red Team Professional) exam - the enumeration-first mindset, the chain of Active Directory misconfigurations I abused from a low-privileged user all the way to the forest root, and what I'd tell anyone starting."
status: published
---

The **CRTP (Certified Red Team Professional)** from Altered Security was the certification that made Active Directory *click* for me. Before it, AD was a box of acronyms; after it, it felt like a system with rules I could reason about and abuse. I passed in June 2025, and this is the writeup I wish I'd read before starting.

> **A note on scope:** CRTP's lab and exam are confidential, copyrighted material, so I won't post hostnames, IPs, hashes, or step-by-step solutions. This is about the *techniques and mindset* - all of which are standard, publicly documented AD attacks - not a walkthrough of the exam.

## What CRTP actually is

CRTP is a beginner-to-intermediate **Active Directory** attack certification built on an "Attacking and Defending Active Directory" lab. It is not about dropping an 0-day - it is about **abusing features and misconfigurations the way they exist in real enterprise domains**: over-permissive delegation, weak service accounts, excessive ACLs (Access Control Lists), and trust relationships between domains.

The exam is **fully hands-on**: no multiple choice. You start as a low-privileged user with VPN access to an internal network, and you work your way to **Domain Admin** - and then across a domain trust to the **forest root** - writing a professional report as you go. Two things matter far more than memorising tools:

- **Enumeration.** Knowing *what to look at* beats knowing *what to run*.
- **Understanding the "why".** If you understand why a golden ticket works, you don't need to memorise the command.

## The shape of the attack path

What CRTP teaches so well is that domain compromise is rarely one exploit - it's a **chain of small, reasonable-looking misconfigurations**. The path I worked followed a progression that is worth internalising as a mental model:

1. **Local privilege escalation** on my own foothold - a third-party service installed with weak file/service permissions, abused to add my user to the local administrators group.
2. **Domain enumeration** to map users, computers, ACLs, delegation and trusts.
3. **Lateral movement** by abusing **constrained delegation** and reusing credentials pulled from memory (pass-the-hash / pass-the-ticket).
4. **A SQL Server** where my compromised account had `sysadmin`, giving command execution and a shell.
5. **DCSync** using an account with replication rights, to pull the `krbtgt` hash.
6. **A golden ticket** to own the domain controller - and then an **inter-realm / cross-domain** escalation to reach the forest root.

Each step was small. The skill the exam measures is *seeing the next step* - and that comes entirely from enumeration.

::meme EVERYONE: "JUST GO FOR DOMAIN ADMIN" || ME: *STILL READING GROUP MEMBERSHIPS LIKE A NOVEL*

## Enumeration first, always

Most of my time was spent enumerating, not exploiting. **PowerView** (part of PowerSploit) and **BloodHound** (fed by SharpHound) were the backbone - BloodHound especially, because a delegation or ACL path that is invisible in a terminal is obvious as a graph.

```powershell
# Who am I, and what can my account reach?
Get-DomainUser -Identity $env:USERNAME | select samaccountname, memberof

# Kerberoastable accounts (a Service Principal Name = SPN set on a user)
Get-DomainUser -SPN | select samaccountname, serviceprincipalname

# Accounts/computers trusted for delegation - often the real pivot points
Get-DomainComputer -TrustedToAuth
Get-DomainUser -TrustedToAuth

# Map domain trusts (direction matters for cross-domain attacks)
Get-DomainTrust
```

The habit that mattered most: **write down every finding as you go.** The exam has a time window, and re-enumerating because you lost a note is the most avoidable way to lose hours.

## A technique worth understanding: constrained delegation

Constrained delegation was the step that taught me the most, so it's worth explaining the *why*. **Kerberos delegation** lets a service act "on behalf of" a user to a *specific* set of other services (that's the "constrained" part - defined by the `msDS-AllowedToDelegateTo` attribute).

If you compromise an account that is **trusted for constrained delegation**, you can use a feature called **S4U (Service-for-User)** to request a service ticket *impersonating any user you choose* - including a Domain Admin - but only to the services that account is allowed to delegate to. Tools like **Rubeus** automate the S4U exchange and drop the resulting ticket into memory, and from there you authenticate as that privileged user.

Why it matters for defenders - and what I now flag on real engagements: delegation is powerful and quiet. **Resource-Based Constrained Delegation (RBCD)** and unconstrained delegation are even sharper edges. Audit `msDS-AllowedToDelegateTo`, mark sensitive accounts as *"Account is sensitive and cannot be delegated,"* and monitor for anomalous S4U ticket requests.

## DCSync and the golden ticket, briefly

The two endgame techniques are worth knowing conceptually:

- **DCSync** abuses the **replication rights** (`DS-Replication-Get-Changes`) that domain controllers use to sync with each other. Any account granted those rights - not just Domain Admins - can *ask a DC for a user's password hash* as if it were another DC. That's how you extract the `krbtgt` hash without ever touching the DC's disk.
- A **golden ticket** is a **Kerberos TGT (Ticket Granting Ticket)** you forge yourself using that `krbtgt` hash. Because every ticket in the domain is ultimately trusted off `krbtgt`, a golden ticket lets you impersonate anyone, anywhere, for as long as the hash is valid - which is why rotating `krbtgt` (twice) is the painful-but-necessary cleanup after a breach.


::meme EXAM HOUR 1: PURE CONFIDENCE || EXAM HOUR 4: "WHAT IS A COMPUTER, EVEN?"

## The exam, and how I managed it

The exam is a **24-hour hands-on assessment** plus a reporting window. My plan:

- **Enumerate the whole reachable surface before exploiting anything.** Rushing the first shell is how people tunnel-vision for six hours.
- **Document commands and screenshots as I went**, so the report wrote itself afterwards. (The report is graded too - treat it like a real client deliverable.)
- **Sleep.** Twenty-four hours is a schedule, not a sprint. Stepping away and coming back solved more than one stuck point for me.

## Zero to success: how I'd prepare from scratch

If you're starting with little AD background, here's the path I'd follow - and the strong hints I wish someone had handed me.

**Step 1: Build the mental model before touching the lab (1-2 weeks).** Nail these concepts cold, because every attack is a variation on them:

- **Kerberos basics:** what a **TGT (Ticket Granting Ticket)** and **TGS (Ticket Granting Service ticket)** are, and the AS-REQ → TGS-REQ → service flow.
- **Delegation:** unconstrained vs constrained vs **RBCD (Resource-Based Constrained Delegation)**.
- **ACLs:** what `GenericAll`, `WriteDacl`, `WriteOwner` and `GenericWrite` each let you do.
- **Trusts:** direction, transitivity, and why intra-forest SIDs aren't filtered.

**Step 2: Learn the toolkit, one tool at a time.** Don't collect scripts - *understand* five: `PowerView` (enumeration), `BloodHound`/`SharpHound` (pathfinding), `Rubeus` (tickets), a katz-family tool like `SafetyKatz` (credentials), and `PowerUpSQL` (MSSQL). If you know *why* each exists, you can improvise when the syntax fails.

**Step 3: Do the lab twice.** First pass: follow along and understand. Second pass: **from a blank page, no notes.** If you can re-own it cold, you're exam-ready - the exam rewards fluency, not recall.

**Step 4: Build two artefacts as you study:**

- A **command cheat-sheet** grouped by phase (enumerate → privesc → move → dominate).
- A **methodology checklist** you run on *every* new host: who am I → where can I go → what's weak → what's the cheapest path.

**Step 5: Practise the report.** The report is graded. Write one for a lab machine before exam day so the format is muscle memory - summary, methodology, findings with screenshots, recommendations.

**Strong hints for exam day:**

- **Enumerate the entire reachable surface before exploiting anything.** The path is usually visible before you fire a single technique.
- **Live in BloodHound** - delegation and ACL paths hide from the terminal.
- **Screenshot everything with the command visible**, the moment it works. Re-creating evidence later costs hours.
- **One foothold at a time.** Fully loot a host (credentials, tickets, sessions) before pivoting.
- **Stuck for an hour? You're missing an enumeration step, not a tool.** Go back and look wider.
- **Sleep.** It's 24 hours - rest beats grinding at hour 19.

::meme REPORT SUBMITTED || ME, REFRESHING EMAIL EVERY 4 MINUTES LIKE IT OWES ME RENT

## Resources that helped me

- The official CRTP course material and lab (Altered Security)
- [The Hacker Recipes - Active Directory](https://www.thehacker.recipes/) for concise, vendor-neutral technique references
- PowerView, Rubeus and BloodHound documentation

---

*Next up: a deeper conceptual dive on individual techniques (constrained delegation, DCSync, Kerberoasting), then CRTO (Certified Red Team Operator) once I clear it - plus a series on Windows and web bypasses from my own lab.*

