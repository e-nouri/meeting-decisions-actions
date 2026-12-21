# Next

## Traces for each model call, with OpenTelemetry

- **What:** one trace follows a meeting from the click of the user to each call of Clairic and Clef. It shows the model, the time, the tokens, the cost, the retries and the results that the checks removed.
- **Why this first:** the extraction is the part that makes mistakes. Today we see that a result is wrong, but not which step failed: the split, the model, the checks or the gate. Without this, each change of prompt or model is a guess.
- **What it unlocks:** the evals. We can compare two versions on the same meetings, with their quality, time and cost, and set the threshold of Clef with numbers.
- **How:** the API, the worker and LiteLLM send traces to an OpenTelemetry Collector, and we read them in Phoenix. We host both, so the traces stay with us.
- **Protection of the data:** the application never puts a transcript, a prompt or an answer in a trace. The Collector checks again, and keeps only the fields of an allow list.
- **Trade-off:** two more services to run. We also need a rule for how long we keep the traces.

**Why not a new feature first:** a user can already correct a wrong result. A better extraction saves this work for every user, and we cannot improve what we do not measure.

The other steps, such as the history of the corrections, CI, and how to scale, are in [Later](LATER.md).
