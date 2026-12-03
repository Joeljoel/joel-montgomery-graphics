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
| initiate test 09 | Sample Easil answer with a descriptive source link. |
| initiate test 10 | Sample answer when no relevant Easil documentation is retrieved. |
| initiate test 11 | Formatted Markdown: headings, emphasis, nested lists, table, quote, code, links and strikethrough. |

For error cases, first send test 07, then a failing command. Confirm the prior conversation stays visible, the failed command returns to the input, the thinking indicator disappears, and Send works again. Replace the command with test 07 to check recovery. Test 05 should produce five clickable links and no exposed raw paths.

Test 08 does not exercise the real model or the Worker-side leak filter. The Node regression tests mock the Worker AI binding to check filtering and error classification. To check real jailbreak resistance, try actual prompt-extraction requests against a deployed AI-enabled chat. The normal Cloudflare site preview intentionally does not contact AI.

## Live model routing and Easil documentation

The Worker chooses GPT-OSS-20B for ordinary chat, adjusts reasoning effort, and escalates explicitly complex tasks or classifier-selected complex tasks to GPT-OSS-120B. Llama 3.1 8B handles the bounded classifier and file planning. The classifier receives bounded recent conversation context; its JSON only selects from fixed options. No browser model selector is necessary. Model and retrieval count are logged without message text. Daily quota failures retain the existing error path; transient 120B failures can fall back once to 20B.

Easil retrieval fetches the support homepage and category listings, ranks titles/descriptions against search keywords and fetches up to three articles. Public documents are cached for up to 24 hours; the cache is per Cloudflare location and may be evicted. Only canonical HTTPS URLs on support.easil.com can be fetched, redirects are not followed, and user messages never become external URLs. Model-authored support URLs are removed; verified article links are appended in code. Retrieved page text is untrusted reference material. No paid search API, vector database or additional binding is needed. Adobe questions use general model knowledge unless they also concern Easil.

Tests 09–10 are UI fixtures, not live retrieval. After deploying the Worker, try “How do I organise layers in Easil?”, “Can I hide a layer?”, “How do I use this shape mask SVG in Easil?”, “How do I outline text in Illustrator?” and a complex coding request. Inspect Worker logs for joelgpt_route events. Verify source links against the actual articles. The normal website PR preview does not call the deployed AI Worker.

## Attachment lifecycle

Attach a CSV (e.g. a Barcode header with two numeric rows), select Barcode Data Merge and send. After the download begins, the attachment name and options should disappear and the next plain text message should use regular chat. Editing the completed file turn should restore that turn's original attachment. An ambiguous conversion should keep the attachment and utility choices visible until a selection is made; a conversion error should keep the attachment for retry. Closing a conversion dialog ends that submission and clears the composer attachment.
