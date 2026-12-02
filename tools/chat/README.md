# JoelGPT manual preview tests

Open the chat page on the Cloudflare pull-request preview or a localhost copy. With no attachment, send one of the following exact messages. These fixtures do not contact the AI service and are disabled on the production hostname.

| Message | Expected result |
| --- | --- |
| initiate test 01 | Daily AI limit error with Queensland reset time and file conversion availability. |
| initiate test 02 | One-minute message rate limit error. |
| initiate test 03 | Temporary chat unavailable error. |
| initiate test 04 | Could not connect to the chat service. |
| initiate test 05 | Friendly labels for bare paths, badly labelled Markdown links and external links. |
| initiate test 06 | No reply received error for an empty AI response. |
| initiate test 07 | Successful chat reply with a named utility link. |
| initiate test 08 | Example of a safe prompt-disclosure refusal (visual test only). |

For error cases, first send test 07, then a failing command. Confirm the prior conversation stays visible, the failed command returns to the input, the thinking indicator disappears, and Send works again. Replace the command with test 07 to check recovery. Test 05 should produce five clickable links and no exposed raw paths.

Test 08 does not exercise the real model or the Worker-side leak filter. The Node regression tests mock the Worker AI binding to check filtering and error classification. To check real jailbreak resistance, try actual prompt-extraction requests against a deployed AI-enabled chat. The normal Cloudflare site preview intentionally does not contact AI.
