# Things Relay: specification

This file says what the Things Relay must do. The code follows it, and every requirement names the one test that proves it. `python3 connectors/check_specs.py` fails if a requirement has no test, a test has no requirement, or a name is wrong.

![Claude reaches a relay on your computer through one HTTPS address. The relay checks the path, the web origin, the key and an allow-list before anything private is touched.](../../docs/private-relay.svg)

## Purpose

Let Claude on any device use the tools Cultured Code ships inside Things for Mac, without opening Things' database, without talking to Things Cloud, and without offering more than you chose.

## Design decisions

1. **Pass through, never reimplement.** Every call goes to `thingscli`. The relay adds a door and nothing else.
2. **An allow-list, not a block-list.** A tool that a later Things version adds stays hidden until this code names it.
3. **Deleting is a separate switch.** Everything else in edit mode can be undone in Things.
4. **Loopback only.** The relay listens on your own machine. HTTPS and the public address belong to the tunnel in front.

This specification was written after the first release of the code, from its behavior and its tests.

## Requirements

| # | Requirement | Test |
| --- | --- | --- |
| 1 | IF the key is missing or wrong, THEN the relay SHALL answer 401. | `test_no_token_is_refused` |
| 2 | The relay SHALL answer 404 for every path but its one endpoint. | `test_other_paths_do_not_exist` |
| 3 | IF a request to the endpoint is not a POST, THEN the relay SHALL answer 405. | `test_get_is_not_offered` |
| 4 | IF a request comes from a web page that is not Claude, THEN the relay SHALL answer 403. | `test_foreign_origin_is_refused` |
| 5 | WHEN a client connects, the relay SHALL agree on a protocol version and pass on Things' own instructions. | `test_initialize` |
| 6 | IF a request names a protocol version the relay does not know, THEN the relay SHALL answer 400. | `test_unsupported_version_header` |
| 7 | WHEN a message needs no answer, the relay SHALL accept it with 202 and an empty body. | `test_notifications_get_202` |
| 8 | IF a body is a batch or not JSON, THEN the relay SHALL answer 400. | `test_batches_and_junk_are_refused` |
| 9 | The relay SHALL offer only the tools named in its allow-list. | `test_only_listed_tools_are_offered` |
| 10 | WHEN an allowed tool is called, the relay SHALL pass the call to Things' tool and return its answer under the caller's id. | `test_call_passes_through_with_the_callers_id` |
| 11 | IF a tool is not in the allow-list, THEN the relay SHALL refuse the call without passing it on. | `test_held_back_tools_cannot_be_called` |
| 12 | IF a method is not supported, THEN the relay SHALL say it was not found. | `test_other_methods_are_not_found` |
| 13 | WHEN Things' tool has stopped, the relay SHALL report that call as failed and start the tool again for the next one. | `test_child_is_restarted` |
| 14 | WHILE in read mode, the relay SHALL offer and accept no tool that changes anything. | `test_read_mode_offers_no_changes` |
| 15 | WHERE deleting is switched on, the relay SHALL offer the delete tool. | `test_delete_is_opt_in` |
| 16 | WHILE in read mode, the relay SHALL NOT offer the delete tool even if deleting is switched on. | `test_delete_never_in_read_mode` |
| 17 | WHEN it makes a token, the relay SHALL store it readable only by you, keep it on the next run, and replace it only when asked. | `test_token_command_writes_a_private_file` |
| 18 | IF Things' tool is not installed, THEN the relay SHALL fail with a clear error. | `test_missing_tool_is_a_clear_error` |

## Not covered

- What Cultured Code's tool does with a call. That is their product, and it is in beta.
- Things being closed, or the Mac locked or asleep. These have not been tested.
- Someone who has both your address and your key. The key is the lock.
