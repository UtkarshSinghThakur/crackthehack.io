---
title: "AppLocker Bypass - CRTO Lab Write-up"
date: 2026-12-06
category: "CRTO"
nav_title: "AppLocker Challenge"
nav_order: 3
tags: [CRTO, AppLocker, Application Control, Evasion]
excerpt: "Bypassing an AppLocker application-control policy to execute a Cobalt Strike Beacon on a locked-down workstation, completed as part of Zero-Point Security's Red Team Ops (CRTO) course."
status: published
---

Bypassing an **AppLocker** application-control policy to execute a Cobalt Strike Beacon on a locked-down workstation, completed as part of Zero-Point Security's **Red Team Ops (CRTO)** course.

<figure><img src="../assets/img/crto-applocker-bypass/1.png" alt="AppLocker Challenge brief beside Cobalt Strike with no Beacons" loading="lazy"><figcaption>Figure 1. The AppLocker Challenge brief - execute a Beacon on the Workstation - with no Beacons yet in Cobalt Strike.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/1.1.png" alt="Lab view switcher showing Attacker Desktop, Workstation, Domain Controller" loading="lazy"><figcaption>Figure 2. Switching the lab view from the Attacker Desktop to the Workstation.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/1.2.png" alt="Workstation Windows login screen for Polly Childs" loading="lazy"><figcaption>Figure 3. Logging into the Workstation as the pchilds domain user (the lab supplies the password).</figcaption></figure>

<details class="section-dropdown" id="overview">
<summary><span>Overview</span><span class="dropdown-icon">+</span></summary>
<div class="section-dropdown-content">
<p>AppLocker is Microsoft's application-control feature: it defines which executables, scripts, installers, and DLLs are allowed to run, usually through rules based on file path, publisher signature, or hash. For an attacker on a locked-down host it's a hurdle between code and execution.</p>
<p><strong>Objective:</strong> execute a Cobalt Strike Beacon on a workstation protected by AppLocker.</p>
<p><strong>Starting position:</strong> a foothold as <code>CONTOSO\pchilds</code> - a Medium-integrity, non-elevated token (the local Administrators group appears as "deny-only"), with PowerShell locked into Constrained Language Mode (CLM). Microsoft Defender is also running on the host.</p>
<p><strong>The approach, in one line:</strong> read the policy to find where it is permissive, drop an executable into a writable folder that an existing path rule already trusts, and run it from there - while clearing a Defender detour and an ACL quirk along the way.</p>
</div>
</details>

## Enumeration

The effective policy can be read two ways. The PowerShell cmdlet is cleaner but noisy - `Get-AppLockerPolicy -Effective -Xml` is a known detection; the registry holds the same data more quietly:

```powershell
Get-ChildItem 'HKLM:\Software\Policies\Microsoft\Windows\SrpV2'
```

<figure><img src="../assets/img/crto-applocker-bypass/2.png" alt="Start menu search opening Windows PowerShell on the Workstation" loading="lazy"><figcaption>Figure 4. On the Workstation, opening Windows PowerShell to read the policy.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/2.1.png" alt="Get-ChildItem of the SrpV2 registry key listing AppLocker collections" loading="lazy"><figcaption>Figure 5. Reading the AppLocker policy from the SrpV2 registry key - the Dll collection has no EnforcementMode (not configured).</figcaption></figure>

The policy broke down as:

| Collection | Enforcement | Rules |
|---|---|---|
| Exe | Enabled | `%PROGRAMFILES%\*`, `%WINDIR%\*` |
| Script | Enabled | `%PROGRAMFILES%\*`, `%WINDIR%\*` |
| Msi | Enabled | Signed installers, `%WINDIR%\Installer\*` |
| Appx | Enabled | Any signed package |
| Dll | NotConfigured | none |

Four findings shaped the attack:

1. **No "Administrators allow-all" rule.** The default rule set usually exempts local admins; it was absent here, so elevating wouldn't have helped - a genuine bypass was required.
2. **Path rules trust whole directory trees.** The `%WINDIR%\*` Exe rule allows any executable located anywhere under `C:\Windows`, regardless of how it got there.
3. **The DLL collection isn't enforced.** A DLL is never checked - a second, independent bypass route.
4. **Constrained Language Mode is on**, which rules out most PowerShell-based execution and pushes toward a native executable or DLL.

## Choosing the bypass

The `%WINDIR%\*` Exe rule is the opening: it trusts anything under `C:\Windows`, but a normal user can't write to most of that tree. The task becomes finding one subfolder `pchilds` can write to. An ACL check (read-only, low-noise) confirmed two:

```
icacls C:\Windows\Tasks      # Authenticated Users:(RX,WD) - can add files
icacls C:\Windows\tracing    # BUILTIN\Users:(RX,W)        - writable (chosen)
```

<figure><img src="../assets/img/crto-applocker-bypass/2.2.png" alt="icacls output for the Windows Tasks and tracing folders" loading="lazy"><figcaption>Figure 6. icacls on C:\Windows\Tasks and C:\Windows\tracing - both are writable by the current user, and tracing was chosen.</figcaption></figure>

Either satisfies the path rule, because AppLocker cares only about a file's *location* for a path-based rule, not its origin. `C:\Windows\tracing` was chosen.

The unenforced DLL collection was kept in reserve as a backup: a Beacon DLL run via a trusted loader such as `rundll32` sidesteps AppLocker entirely, since DLLs are never evaluated. It wasn't needed, but it's the fallback if the EXE route is blocked.

## Execution

**1: Generate the payload.** A stageless x64 Windows EXE Beacon tied to an HTTP listener (via Cobalt Strike → Payloads → Windows Stageless Payload). Stageless keeps it to one self-contained file with no second network fetch. Crucially, the team server had a patched/custom Artifact Kit loaded - without it, Defender flags the stock template on sight.

<figure><img src="../assets/img/crto-applocker-bypass/3.png" alt="Lab view switcher selecting Attacker Desktop" loading="lazy"><figcaption>Figure 7. Switching back to the Attacker Desktop to build the payload.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.1.png" alt="Cobalt Strike Payloads menu with Windows Stageless Payload" loading="lazy"><figcaption>Figure 8. Cobalt Strike Payloads menu: Windows Stageless Payload.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.2.png" alt="Windows Executable Stageless dialog before choosing a listener" loading="lazy"><figcaption>Figure 9. The stageless Windows EXE dialog (x64), before picking a listener.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.3.png" alt="Choosing the HTTP reverse_http Beacon listener" loading="lazy"><figcaption>Figure 10. Choosing the HTTP Beacon listener.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.4.png" alt="Stageless EXE dialog with the http listener set, Generate highlighted" loading="lazy"><figcaption>Figure 11. Generating the EXE with the HTTP listener set.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.5.png" alt="Save dialog naming the payload beacon_x64.exe" loading="lazy"><figcaption>Figure 12. Saving the payload as beacon_x64.exe.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.6.png" alt="Information dialog confirming the EXE was saved" loading="lazy"><figcaption>Figure 13. Confirmation that the EXE was saved to the Attacker Desktop.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/3.7.png" alt="Script Manager showing the custom artifact.cna loaded" loading="lazy"><figcaption>Figure 14. The custom Artifact Kit (artifact.cna) loaded in Script Manager, so the template evades Defender.</figcaption></figure>

**2: Host it.** Site Management → Host File, pointed at the EXE, served over Cobalt Strike's web server (`http://10.0.0.5:80/...`).

<figure><img src="../assets/img/crto-applocker-bypass/4.png" alt="Site Management menu with Host File highlighted" loading="lazy"><figcaption>Figure 15. Site Management: Host File, to serve the EXE over Cobalt Strike's web server.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/4.1.png" alt="Host File dialog serving beacon_x64.exe on 10.0.0.5 port 80" loading="lazy"><figcaption>Figure 16. Hosting beacon_x64.exe at http://10.0.0.5:80/download/file.ext.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/4.2.png" alt="Lab view switcher selecting Workstation" loading="lazy"><figcaption>Figure 17. Switching back to the Workstation to fetch the file.</figcaption></figure>

**3: The Defender detour.** The first delivery used `certutil` to download the file - and Defender quarantined it. The cause was not the file but the method: `certutil` used as a downloader is behaviourally flagged. Re-downloading the same file through the browser landed it clean, which confirmed the artifact itself was fine and that the earlier catch was delivery-based. Key lesson: antivirus sits *in front of* AppLocker - the artifact (and its delivery) must beat AV before the AppLocker bypass is even tested.

<figure><img src="../assets/img/crto-applocker-bypass/5.png" alt="Edge browser navigating to the Cobalt Strike download URL" loading="lazy"><figcaption>Figure 18. On the Workstation, downloading the Beacon through the browser (not certutil, which Defender flags).</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.1.png" alt="Edge downloads panel showing file.ext" loading="lazy"><figcaption>Figure 19. The file downloads cleanly as file.ext and survives on disk.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.2.png" alt="File Explorer context menu with Rename on file.ext" loading="lazy"><figcaption>Figure 20. Renaming the downloaded file.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.3.png" alt="Rename confirmation changing the extension to .exe" loading="lazy"><figcaption>Figure 21. Changing the extension to .exe.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.4.png" alt="Context menu Open on the renamed file in Downloads" loading="lazy"><figcaption>Figure 22. Running it from the Downloads folder.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.5.png" alt="SmartScreen prompt for an unknown publisher, Run selected" loading="lazy"><figcaption>Figure 23. The SmartScreen prompt (Unknown Publisher); choosing Run.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/5.6.png" alt="Dialog: this app has been blocked by your system administrator" loading="lazy"><figcaption>Figure 24. AppLocker blocks it from Downloads: 'This app has been blocked by your system administrator.' Downloads is not a trusted path, which is why the file must move into C:\Windows.</figcaption></figure>

**4: The ACL twist.** The file was copied into `C:\Windows\tracing` and renamed to `.exe`, but the first run failed with "Windows cannot access the specified device, path or file." This was neither AppLocker nor AV - it was an ACL issue: the folder grants Users an inherited R,W (read + write) but no execute, so a dropped file can't run. Because the file was copied in, `pchilds` owns it and can rewrite its DACL:

```powershell
icacls "C:\Windows\tracing\file.exe" /grant "$($env:USERDOMAIN)\$($env:USERNAME):(RX)"
```

<figure><img src="../assets/img/crto-applocker-bypass/6.png" alt="Context menu Copy on the EXE in Downloads" loading="lazy"><figcaption>Figure 25. Copying the EXE out of Downloads.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/6.1.png" alt="Pasting the EXE into C:\Windows\tracing" loading="lazy"><figcaption>Figure 26. Pasting it into C:\Windows\tracing, a path the %WINDIR%\* rule trusts.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/6.2.png" alt="Context menu Open on the EXE inside C:\Windows\tracing" loading="lazy"><figcaption>Figure 27. Running it from C:\Windows\tracing.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/6.3.png" alt="Error dialog: Windows cannot access the specified device, path or file" loading="lazy"><figcaption>Figure 28. This time it is not AppLocker but an ACL error - the folder grants read/write but not execute.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/7.png" alt="Start menu opening Windows PowerShell" loading="lazy"><figcaption>Figure 29. Opening PowerShell to fix the file's permissions.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/7.1.png" alt="icacls grant RX on the file, successfully processed" loading="lazy"><figcaption>Figure 30. icacls /grant giving the current user execute (RX) on the file: 'Successfully processed 1 files.'</figcaption></figure>

**5: Run it.** With execute rights granted, the EXE runs from its trusted `%WINDIR%` location and the Beacon checks in - AppLocker logs an **8002** (allowed), not an **8004** (blocked). Objective met.

<figure><img src="../assets/img/crto-applocker-bypass/8.png" alt="Context menu Open on the EXE in tracing after the grant" loading="lazy"><figcaption>Figure 31. Running the EXE again from C:\Windows\tracing.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/8.1.png" alt="Task Manager showing the file process running" loading="lazy"><figcaption>Figure 32. Task Manager shows the file process running on the Workstation.</figcaption></figure>
<figure><img src="../assets/img/crto-applocker-bypass/8.2.png" alt="Cobalt Strike Beacon checked in as pchilds on LON-WKSTN-1 with whoami" loading="lazy"><figcaption>Figure 33. Objective met: the Beacon checks in as pchilds on LON-WKSTN-1, and whoami confirms CONTOSO\pchilds.</figcaption></figure>

## Detection & OPSEC

| Signal | What a defender sees | Mitigation used |
|---|---|---|
| `Get-AppLockerPolicy` | A known-detected cmdlet for policy enumeration | Read the SrpV2 registry key instead |
| `certutil` download | Behaviourally flagged as a LOLBAS downloader | Delivered via the browser |
| AppLocker 8002 | "Allowed" run events - allowed activity is still logged | Minimised execution; accepted as unavoidable |
| AppLocker 8004 | "Blocked" run events - the high-signal alert a hunter looks for | Never triggered - the bypass stayed within an allow rule |
| `icacls /grant` on a system-folder EXE | An unusual DACL change inside `C:\Windows` | Noted as a hunt-able anomaly for a real engagement |

The layering point is the one worth internalising: antivirus evaluates the artifact *before* AppLocker ever does. A clean, AV-evading payload delivered by a quiet method is the prerequisite; the AppLocker bypass is only reached once the file survives on disk. Getting that order wrong (as the `certutil` attempt showed) makes you debug the wrong control.

## Key takeaways

- **Path rules trust location, not provenance.** A default `%WINDIR%\*` rule allows any executable physically located under `C:\Windows` - find a writable subfolder in that tree and the rule works for you.
- **Writable is not the same as executable.** A folder that only grants R,W won't let a dropped file run; because you own the file you copied in, you can grant yourself execute (`/grant …:(RX)`). The two-step - drop, then grant execute - is the part most people miss.
- **Antivirus comes first.** The payload must beat AV (and its delivery must stay quiet) before AppLocker is even the relevant control. Diagnose the layers in the right order.
- **Know your backup route.** An unenforced DLL collection means a DLL bypasses AppLocker entirely - worth confirming during enumeration so you have a fallback.
- **Enumerate quietly.** Prefer the registry over `Get-AppLockerPolicy`, and keep checks read-only (`icacls`, no test writes) so the recon itself doesn't raise flags.
