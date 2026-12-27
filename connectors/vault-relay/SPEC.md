# Vault Relay for Obsidian: specification

This file says what the Vault Relay must do. The code follows it, and every requirement names the one test that proves it. `python3 connectors/check_specs.py` fails if a requirement has no test, a test has no requirement, or a name is wrong.

![Claude reaches a relay on your computer through one HTTPS address. The relay checks the path, the web origin, the key and an allow-list before anything private is touched.](../../docs/private-relay.svg)

## Purpose

Let Claude read an Obsidian vault on your computer (a folder of Markdown files) from any device, without copying the notes to a service, without giving Claude a way to change them, and without exposing the folders you call private.

## Design decisions

1. **Read-only by absence.** There is no write tool to misuse, so there is no write mode to configure wrongly.
2. **Blocked means nonexistent.** A blocked note gets the same answer as a note that was never there. Claude is told in its instructions that something missing may be private.
3. **The block list is required.** The relay will not start without the file. Sharing everything takes a deliberate empty file.
4. **Links are followed first, then judged.** The check runs on the real path, so a link cannot lead out of the vault or into a blocked folder.
5. **The server decides, not the prompt.** Nothing here depends on asking Claude to leave a folder alone.

## Requirements

| # | Requirement | Test |
| --- | --- | --- |
| 1 | WHEN a request carries the right key, the relay SHALL answer it. | `test_the_right_key_opens_it` |
| 2 | IF the key is missing or wrong, THEN the relay SHALL answer 401. | `test_no_key_or_a_wrong_key_is_refused` |
| 3 | The relay SHALL answer 404 for every path but its one endpoint, with or without a key. | `test_other_paths_do_not_exist` |
| 4 | IF a request comes from a web page that is not Claude, THEN the relay SHALL answer 403. | `test_a_foreign_web_page_is_refused` |
| 5 | The relay SHALL offer exactly four tools, all marked read-only. | `test_every_tool_only_reads` |
| 6 | WHEN a note is not blocked, the relay SHALL find it by its words and return its text. | `test_a_note_can_be_found_and_read` |
| 7 | IF a path is under a blocked folder, in any letter case or spelling of the path, THEN the relay SHALL say there is no such note. | `test_a_blocked_note_cannot_be_read` |
| 8 | The relay SHALL leave blocked notes out of every search, list and recent result. | `test_blocked_notes_never_show_in_search_or_lists` |
| 9 | IF a path or link leads outside the vault or into a blocked folder, THEN the relay SHALL refuse it. | `test_paths_and_links_cannot_leave_the_vault` |
| 10 | The relay SHALL never serve dot folders or files named like credentials, whatever the block list says. | `test_credential_files_and_dot_folders_are_never_served` |
| 11 | WHEN a note is longer than one part, the relay SHALL say so and give the next offset. | `test_a_long_note_comes_in_parts` |
| 12 | The relay SHALL log which tool ran and the path asked for, and never a search or a key. | `test_the_log_never_holds_a_search_or_the_key` |
| 13 | IF the block list file is missing, THEN the relay SHALL refuse to start and name the file. | `test_it_will_not_start_without_a_block_list` |
| 14 | WHEN it makes a token, the relay SHALL store it readable only by you and SHALL NOT print it. | `test_the_token_file_is_private_and_never_printed` |

## Not covered

- What Claude does with a note after reading it. The text becomes part of that chat.
- A note that contains instructions aimed at Claude. The relay tells Claude that notes are data, which helps but is not a guarantee.
- Someone who has both your address and your key. The key is the lock.
