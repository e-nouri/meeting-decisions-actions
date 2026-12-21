# Notes for review

Points to review or raise at the debrief, added as the work goes.

## The `.env` file is in Git

- **Why:** you can start the project with one command, without a setup step.
- **Is it safe?** The file contains only local passwords. The database and LiteLLM have no port open to the host.
- **In a real project:** `.env` is not in Git. The secrets come from a secret manager.

## The Vercel AI SDK is not stable yet for `judge`

- **What:** `judge` uses `experimental_decide`. The SDK calls this function experimental, so an update can change it. `extract` uses the normal `generateText`.
- **Why:** decision models such as Clef are recent. Clef came out in October 2026, and the tools are still changing.
- **How we limit the risk:** only `apps/api/src/models/client.ts` calls the SDK. Its tests check the requests and the errors, so run them after each update.
- **Tested by hand:** the tests use a fake LiteLLM. We also called both real models through LiteLLM and LM Studio.
- **Limit of LM Studio:** it refuses a call to Clef above 512 tokens. So the code sends a short passage, and one question for each call.

## The models

| Work | Model | File |
| --- | --- | --- |
| Extraction | `clairic-flash` (9B) | [Xylolabs/clairic-flash-GGUF](https://huggingface.co/Xylolabs/clairic-flash-GGUF), `Q4_K_S`, 6.3 GB |
| Gate | `cloudflare_clef-flash` (9B) | [bartowski/Cloudflare_clef-flash-GGUF](https://huggingface.co/bartowski/Cloudflare_clef-flash-GGUF), `Q4_K_S`, 6.7 GB |

We use LM Studio 0.4.30 on a Mac with an M1 Max and 32 GB of memory. The other services start without LM Studio.

1. Install LM Studio.
2. Download the models. Select `Q4_K_S`.

   ```sh
   lms get --select https://huggingface.co/Xylolabs/clairic-flash-GGUF
   lms get --select https://huggingface.co/bartowski/Cloudflare_clef-flash-GGUF
   ```

3. Load the models and start the server.

   ```sh
   lms load clairic-flash -c 8192
   lms load cloudflare_clef-flash -c 8192
   lms server start
   ```

4. Make sure that `lms ps` shows the two names of the table. LiteLLM uses these names.

To use other models, change `infra/litellm/config.yaml`.

## The cost of an extraction is zero with LM Studio

- **Why:** LM Studio returns the tokens in and out, but no cost. The model runs on our machine, so nobody charges for a token. We give these models a price of zero in `infra/litellm/config.yaml`.
- **What we really pay:** the machine. See [Cost](COST.md).
- **If we change the provider:** LiteLLM calculates the cost of each call and returns it with the answer. We change the model in the config and remove the price of zero. The code does not change.
- **If LiteLLM does not know the price:** it returns no cost. The page then says that the cost is not known. It does not show zero.
