# Features

This is the scope that we deliver. The need: three weeks after a meeting, a user can still find who must do what, and what was decided.

## 1. See only what you can open

- Select a user from a list.
- A user sees a meeting if they own it, attended it, or received it as a share. The meeting must be in their organization.
- An administrator has no automatic access to the meetings of other persons.

## 2. Extract the decisions and the actions

- Start the extraction from the page of the meeting. The application stays usable, and the page shows the progress.
- Each result has a quote from the transcript. An action also has an owner and a due date, when the meeting gives them.
- Each result shows its confidence and its time in the meeting.
- If the confidence is low, or if the owner is not clear, the result waits for approval. A person approves it, corrects it or rejects it. Until then, it is not in "My actions" or "Decisions".
- If there is nothing to extract, the page says it.
- If the extraction fails, the page shows the reason, and the user can start it again.
- If a new run would fail again, or after 3 failed runs, the extraction is blocked. The page says it, and the user cannot start it again. Only `scripts/unblock.sh` can release it.

## 3. Correct the results

- Change, add or remove a decision or an action. Mark an action as done.
- Select a quote to see it in the transcript.
- A new extraction does not delete the corrections of a user.

## 4. Follow up on all your meetings

- "My actions" shows your actions from all the meetings that you can open. The late actions are first.
- "Decisions" shows all the decisions that you can see.

## 5. Share the results

- The owner of a meeting shares its results with a colleague of the same organization, and can stop the share.
- The colleague can read the results. They cannot change them, and they do not see the transcript or the quotes.

## 6. Control the tokens

- The application extracts a meeting once and keeps the result. To open a page never calls the model.
- The page of the meeting shows the tokens used.

## 7. Keep an audit journal

- The application records who opened, extracted, corrected or shared a meeting, and each refused access.
