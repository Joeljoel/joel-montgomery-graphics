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

Attach a CSV (a Barcode header with two numeric rows is enough) and send "Convert this" or send with no instruction. The composer clears immediately, and the original file appears only in that submitted turn. Choose Barcode Data Merge or type "Create barcodes" in the next message; that message must contain only text, while the browser processes the original file. Check that after completion a normal message uses regular chat. A failed conversion retains the original file in a pending task without reattaching it. Use Cancel file task to discard the pending task. A new file replaces the pending task; New chat clears it. Editing the original attachment turn restores its file intentionally. Pending state is local to the current conversation branch and is not persisted across a reload. File bytes never go to the AI; only instruction, format, and basic PDF measurements are used for planning. General questions can use normal chat while a file is pending. The file follow-up routing uses the existing bounded planner and simple local heuristics, not unrestricted document Q&A.

## Image generation

Type initiate test 12 in a website PR preview to display a real published FLUX.2 Klein 4B image (a beaver building a dam, 1024 × 1024, four steps, qint8, local MLX inference by Vincent Gourbin). The fixture fetches the pinned source PNG from the MIT-licensed example repository and uses the same image display, expansion and download controls as live images. It consumes no AI credits; the network must allow access to the published sample. The sample is not a Cloudflare-hosted output. Any image request on the preview shows the same sample.

Live: type "Generate an image of a blue abstract background". Use the ordinary Attach file control to upload a JPG/PNG/WebP, then ask for an image edit or creation; it is resized to at most 512 × 512 before being transmitted to the image model. Follow-up edits can use the immediately preceding generated image. Original reference files and generated images are held in browser memory, not uploaded to persistent storage; a new chat releases generated object URLs. The Worker uses the documented FLUX.2 Klein 4B multipart binding, fixed 4 steps, bounded image sizes, separate rate limit of 3/minute/IP/Cloudflare location and the existing shared neuron allowance. Provider safeguards stay intact; provider errors are mapped to readable messages. No extra moderation API or additional AI prompt-refinement calls. Automatic intent is heuristic: use explicit image creation/edit wording for unusual phrasing. A reference without an edit request is held locally for follow-up; general image analysis is not supported. Images have hover-only expand/download icon overlays on desktop, keyboard focus reveals them, and touch devices show the icons continuously. The lightbox has icon controls above the image in both themes. No change to local file processing.

### Regeneration and model selection

Hover the generated image (controls stay visible on touch). In order: Regenerate with Klein 4B / model dropdown, Expand, Download. The dropdown selects Schnell, Klein 4B or Klein 9B. 9B has a usage warning and requires Yes in the same split control before inference. No automatic escalation. Regeneration replaces the displayed variant for the current conversation branch; the prompt and reference are retained. The selected model is shown in the image caption. Schnell is disabled for reference edits and uses the provider's default dimensions (Cloudflare only documents prompt and steps for Schnell). The initial model is 4B in Australia and Schnell elsewhere. On the PR preview run initiate test 12; choose each model to swap to genuine published model samples. Both Klein samples use the same beaver prompt; Schnell uses a different ComfyUI example. These are demonstrations of model outputs rather than matched benchmarking or Cloudflare inference. No AI credits used in preview. The models' hosted terms apply to actual usage.

The same regenerate control is available inside the dark lightbox; successful regeneration updates both the expanded image and its inline counterpart without closing the lightbox. The control and dropdown share a fixed desktop width with responsive shrinking on small screens, a 4px menu gap and the supplied tick SVG geometry.

## Regional access

Australian visitors retain 20 chat/planning requests per minute and 3 image generations per minute per IP per Cloudflare location. All other or unknown regions use a 5/minute text/planning limit and FLUX.1 Schnell only. A SQLite Durable Object keyed by a hashed IP enforces a strict rolling four image attempts per hour globally, including failed inference attempts once reserved. Its migration and binding are declared in the Worker configuration. Local conversions and the rest of the site remain unrestricted. The public policy endpoint returns only access capabilities, not the IP or exact country. The browser shows the regional notice, defaults to Schnell and disables other models; the Worker independently enforces this and rejects reference requests. Run initiate test 12 to simulate Australia, initiate test 13 to simulate overseas and display Schnell (then try three regenerations and the next attempt is blocked). Test 14 simulates the overseas text rate limit. Preview fixtures make no AI calls; actual regional enforcement requires Worker deployment.

Visitor-facing regional notices and quota errors intentionally omit numeric allowances. The policy endpoint exposes only model availability and whether regional restrictions apply. Exact enforcement values remain in server configuration and tests (the repository is public).

## Global Klein 9B quota

All validated Klein 9B requests (including reference edits and regenerations) reserve one slot from a single global rolling quota of two attempts per ten minutes, after the ordinary per-IP limiter and before inference. Failed inference attempts count once reserved. The existing SQLite Durable Object binding is reused with a separate singleton name and storage key; no new migration or binding is needed. Regional model restrictions, other models, and ordinary rate limits are unchanged. Run `initiate test 15` in the website preview, select Klein 9B and confirm three successive regenerations: the first two show the published sample and the third displays the exact quota message. Choose 4B or Schnell to continue. This test uses a simulated counter, no AI calls, and can be reset by running test 15 again; test 12 remains unrestricted for normal UI testing.

## Image history and chat sizing

The message area grows to fit available space in the outer browser viewport, then scrolls internally; very short viewports may still require page scrolling. Each successful regeneration appends a version to the current branch instead of replacing it. Use the previous/next arrows and count below the image or in the lightbox. Downloads, captions and subsequent image edits use the displayed version. Branches inherit immutable history snapshots; regenerating or selecting versions on one branch does not overwrite another. Versions are retained in browser memory until New chat or reload. No AI calls are needed to navigate history. Klein 9B output retains its actual model caption, but the regenerate selector defaults to Klein 4B every time a 9B version is displayed (Schnell remains the only option in restricted regions). Test using initiate test 12, choose 9B and confirm, then regenerate with 4B and navigate back and forward; test 15 also retains the global-quota simulation.

## Conversational voice

Chat's shared system instructions now describe Joel's conversational writing style: understated Australian English, practical reasoning, natural qualifications and concrete examples, brief paragraphs, proportionate formatting, design specificity and acknowledgement of uncertainty or mistakes. Nine synthetic examples demonstrate different conversational situations. Optional speech habits include understated acknowledgements, delayed clarifications, everyday approximations, spaced hyphens, 'ok' and 'eg', and occasional single-word capital emphasis. These are context-dependent patterns, not a required phrase bank. Intentional misspellings, forced catchphrases, excessive formatting, gratuitous praise and impersonating Joel are discouraged. The identity-question feature, public site guide, disclosure filter, model routing and file planner are unchanged. Both GPT-OSS tiers receive the same voice instructions. This is prompt conditioning, not fine-tuning or a guarantee of exact imitation. Preview fixtures are still mocked; after deploying, try a short confirmation, a design critique, a troubleshooting follow-up, a more complex script request and a question about identity. Check that the tone is natural, facts remain correct and technical instructions stay readable.
