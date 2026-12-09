---
title: "Sublime Text Build 4143: Licence-Check Reverse Engineering Case Study"
date: 2026-12-04
category: "Application"
nav_title: "Sublime Text"
nav_order: 1
tags: [Reverse Engineering, Windows, PE Analysis, Binary Integrity, Software Licensing]
excerpt: "An evidence-led walkthrough of the supplied Sublime Text Build 4143 research sequence, including HexEd.it, byte-pattern search, export, Windows permissions and SmartScreen."
status: published
---

# Sublime Text Build 4143: Licence-Check Reverse Engineering Case Study

This article records a reverse-engineering exercise against Sublime Text Stable Channel Build 4143. It follows the supplied POC sequence and screenshots in order: identify the build, locate the executable, open it in HexEd.it, inspect the Search panel, locate a byte-pattern match, review the edit and export stages, examine Windows permissions, and record the resulting application and SmartScreen states.

The target is a historical application build. The screenshots are evidence of the workflow and visible application states. They do not independently establish the provenance of a modified executable or prove that a displayed registration state represents a valid licence.

**Scope of publication:** This is a technical case study of executable inspection and software-tampering risks. The exact replacement byte sequence and instructions that would turn the supplied sequence into a working commercial licence bypass are omitted. The hex-editor screenshots are included with the byte-edit region obscured. This preserves the research context without distributing a ready-to-use activation patch.

## 1. Target and environment

The About dialog identifies the target as Sublime Text Stable Channel Build 4143. The supplied screenshots also show the application running in a Windows 11 virtual machine under Oracle VirtualBox.

For reproducibility, record the application build, operating-system build, architecture, installation path, executable size, SHA-256 hash and signature status. A version number alone is not enough to reproduce a binary-analysis result. Compiler output and code layout can differ between builds.

<figure><img src="../assets/img/sublime-research/02-application-about.png" alt="Sublime Text About dialog showing Build 4143" loading="lazy"><figcaption>Figure 1. About dialog showing Sublime Text Stable Channel Build 4143.</figcaption></figure>
<figure><img src="../assets/img/sublime-research/15-virtual-machine-result.png" alt="Sublime Text running in the Windows virtual machine" loading="lazy"><figcaption>Figure 2. The Windows virtual-machine environment used for the observation.</figcaption></figure>

## 2. Record the initial application state

The supplied evidence includes registered and unregistered UI states. Capture these before analysing the executable. Treat the state displayed by the application as an observation only. It does not prove how the state was reached or whether the application has validated a legitimate entitlement.

<figure><img src="../assets/img/sublime-research/03-registered-state.png" alt="Sublime Text displaying a registered state" loading="lazy"><figcaption>Figure 3. Registered state shown in the supplied evidence.</figcaption></figure>
<figure><img src="../assets/img/sublime-research/04-unregistered-state.png" alt="Sublime Text displaying an unregistered state" loading="lazy"><figcaption>Figure 4. Unregistered state shown in the supplied evidence.</figcaption></figure>
<figure><img src="../assets/img/sublime-research/05-application-state-evidence.png" alt="Additional application-state screenshot" loading="lazy"><figcaption>Figure 5. Additional application-state evidence.</figcaption></figure>

## 3. Locate and preserve `sublime_text.exe`

The Explorer screenshot identifies the Sublime Text installation directory and `sublime_text.exe`. Before static analysis, preserve an untouched copy and record its metadata.

The following commands collect evidence without changing the executable or its permissions:

```powershell
Set-Location "C:\Program Files\Sublime Text"
Get-Item .\sublime_text.exe | Select-Object FullName, Length, LastWriteTime
Get-FileHash .\sublime_text.exe -Algorithm SHA256
Get-AuthenticodeSignature .\sublime_text.exe
```

Keep the original sample and any research copy in separate directories. A SHA-256 change confirms that file content changed. It does not identify which instructions changed or whether the change is malicious.

<figure><img src="../assets/img/sublime-research/06-install-directory.png" alt="Sublime Text installation directory containing sublime_text.exe" loading="lazy"><figcaption>Figure 6. Installation directory and target executable.</figcaption></figure>

## 4. Open HexEd.it and load the executable

The submitted POC uses the browser-based hex editor at:

[https://hexed.it/](https://hexed.it/)

The recorded interface sequence is:

1. Open HexEd.it.
2. Select **Open file**.
3. Choose the research copy of `sublime_text.exe`.
4. Wait for the file to load.
5. Confirm that the editor displays the file content.

The screenshots show the file-open and editor views. Do not upload confidential binaries to a third-party service unless the file owner and your organisation permit it. For sensitive samples, use a local hex editor.

<figure><img src="../assets/img/sublime-research/07-hex-editor-open-file.png" alt="HexEd.it file-open stage with editor content obscured" loading="lazy"><figcaption>Figure 7. HexEd.it file-open stage. The editor data area is obscured in this published copy.</figcaption></figure>

## 5. Inspect the Search panel

The next POC stage selects **Search** in the left-hand panel. Hexadecimal search works on byte values in the file. It does not search source-code statements or understand the purpose of an instruction.

The supplied screenshot shows a byte-pattern search being entered. The exact pattern is withheld because it is the signature used by the submitted licence-check patch. For a safe, reproducible exercise, use a crackme or a small executable you compiled yourself, then record:

- The test binary's SHA-256 hash.
- The exact test pattern.
- The offset returned by the editor.
- The surrounding bytes.
- The disassembly at that offset.
- The result of comparing the original and test files.

<figure><img src="../assets/img/sublime-research/08-hex-editor-search.png" alt="HexEd.it Search panel with byte content obscured" loading="lazy"><figcaption>Figure 8. Search-panel stage. Search values are obscured.</figcaption></figure>

## 6. Find and interpret a match

The POC then uses **Find next** to move to a matching byte sequence. A match identifies a location in the file. It does not, by itself, explain the instruction or the program behaviour.

For a controlled test binary, record the file offset and inspect the surrounding instructions in a disassembler. Confirm instruction boundaries and identify any comparison, test or conditional-branch operation. Then trace the branch targets to understand the two possible execution paths.

A byte pattern can change between builds because of compiler version, optimisation, architecture and unrelated code changes. Never assume that an offset or pattern from one build applies to another.

<figure><img src="../assets/img/sublime-research/09-hex-editor-match.png" alt="Hex editor match stage with byte values obscured" loading="lazy"><figcaption>Figure 9. Find-next result. The matched byte values are obscured.</figcaption></figure>

## 7. Review the edit stage

The supplied POC includes a one-by-one byte-edit stage. The before-and-after values are intentionally obscured in this article because reproducing the replacement sequence would provide the operative licence-circumvention patch.

The underlying technical concepts can still be examined on a controlled binary:

1. Preserve the original test executable.
2. Record its hash and file size.
3. Inspect the relevant function in a disassembler.
4. Identify the instruction boundaries.
5. Make a documented change to the test program only.
6. Save the output as a separate file.
7. Compare the original and output binaries.
8. Re-run the test and record the observed behaviour.

Do not infer that a UI state change proves a secure or valid entitlement decision.

<figure><img src="../assets/img/sublime-research/10-hex-editor-edit.png" alt="Hex editor edit stage with byte values and replacement data obscured" loading="lazy"><figcaption>Figure 10. Edit-stage evidence. The byte values and replacement data are obscured.</figcaption></figure>

## 8. Export the research copy

The next supplied step selects **Export** and saves the editor output. Exporting writes a file; it does not validate the executable or prove that the file remains trustworthy.

For a controlled test, export to a separate output path. Then compare hashes:

```powershell
Get-FileHash .\original-test.exe -Algorithm SHA256
Get-FileHash .\exported-test.exe -Algorithm SHA256
```

If the hashes differ, use a binary-diff tool to identify the changed regions. Preserve both files and document the tool version and output path.

<figure><img src="../assets/img/sublime-research/11-hex-editor-export.png" alt="Hex editor export interface" loading="lazy"><figcaption>Figure 11. Export stage shown in the supplied POC.</figcaption></figure>
<figure><img src="../assets/img/sublime-research/12-file-export-evidence.png" alt="File export or save evidence" loading="lazy"><figcaption>Figure 12. File-save evidence from the supplied sequence.</figcaption></figure>

## 9. Understand the Windows `icacls` stage

The supplied terminal step changes the access-control entries for `sublime_text.exe`. `icacls` manages Windows discretionary access control lists (DACLs). It can display and modify permissions on files and directories.

Changing permissions does not validate a binary, restore a digital signature or make a modified executable trustworthy. Broad Full Control permissions should not be granted without a clear administrative requirement.

To inspect the current permissions without changing them, use:

```powershell
icacls "C:\Program Files\Sublime Text\sublime_text.exe"
```

For a defensive report, record the existing ACL, the account that owns the file, the effective access required for the intended task and any unexpected permission changes. Restore vendor software through a trusted installer rather than weakening permissions to run an untrusted executable.

<figure><img src="../assets/img/sublime-research/13-windows-permissions.png" alt="Windows terminal and permissions stage" loading="lazy"><figcaption>Figure 13. Windows permission-management stage in the supplied evidence.</figcaption></figure>

## 10. Interpret the SmartScreen result

The screenshots include a Windows SmartScreen warning stating that Windows protected the PC and showing an unknown publisher.

SmartScreen reputation warnings and antivirus detections are different signals. A warning can appear when Windows cannot establish sufficient reputation or publisher trust. It does not, by itself, prove that a file contains malware. Equally, a file launching without a warning does not prove that it is safe.

For a binary with uncertain integrity:

- Verify its source and digital signature.
- Compare its hash with a trusted vendor copy.
- Review endpoint-protection events.
- Do not bypass a warning simply to test an untrusted file.
- Replace the executable with a known-good vendor copy if integrity cannot be established.

<figure><img src="../assets/img/sublime-research/14-smartscreen-warning.png" alt="Windows SmartScreen warning for an executable with an unknown publisher" loading="lazy"><figcaption>Figure 14. SmartScreen warning shown in the supplied screenshots.</figcaption></figure>

## 11. Record the final application state

The final screenshot shows the application displaying a registered state in the virtual machine. Record this as an observed UI state. The screenshot does not independently prove licence validity, file provenance or the exact internal code path responsible for the state.

A sound reverse-engineering report separates evidence from interpretation. State what the screenshots show, what you measured and what remains unverified.

## 12. Defensive lessons

- **Code signing:** Sign release binaries and verify signatures before distribution.
- **Integrity monitoring:** Record known-good hashes and alert on unexpected executable changes.
- **Trusted updates:** Distribute updates through authenticated vendor channels.
- **Entitlement design:** Avoid relying solely on a client-side Boolean or local state for valuable entitlements.
- **Tamper resistance:** Treat anti-tamper measures as defence-in-depth rather than a replacement for sound trust boundaries.
- **Endpoint visibility:** Correlate file creation, executable replacement, signature changes and unusual process launches.
- **Evidence handling:** Preserve original samples, record hashes and document every transformation.

## Conclusion

This case study follows the supplied Sublime Text Build 4143 POC sequence from application identification through HexEd.it inspection, byte-pattern search, edit and export stages, Windows permissions and SmartScreen. The screenshots preserve the chronology of the research.

The important distinction is between observing a changed application state and proving why it changed. Hashes establish file differences, disassembly explains instruction flow, ACL inspection explains access rights, and signature and reputation checks help assess trust. Each answers a different question.
