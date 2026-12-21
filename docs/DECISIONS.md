# Decisions

The need: three weeks after a meeting, a user can still find who must do what, and what was decided. These are the decisions that mattered most. The others, with their trade-offs, are in [All the decisions](DECISIONS_DETAILS.md).

## 1. The database separates the organizations

- **What:** PostgreSQL row-level security hides the rows of the other organizations, even if a query forgets the filter. Then the backend checks who can open each meeting. An administrator has no automatic access.
- **Why:** the transcripts contain medical details and salaries. One forgotten filter must not show them.
- **Trade-off:** we write the policies in SQL, and each transaction must say its organization.

## 2. A share gives the results, not the transcript

- **What:** a colleague who receives a meeting sees its decisions and actions. They do not see the transcript or the quotes.
- **Why:** the brief does not say it, so we chose the strict reading. We can open it later, but nobody can take back what a person already read.
- **Trade-off:** the colleague cannot compare a result with the words of the meeting.

## 3. Small models that we host

- **What:** Clairic extracts and Clef judges. Both run in LM Studio, behind LiteLLM.
- **Why:** no transcript leaves the machine. We can host these models on premise and fine-tune them, and their typed answers are easy to check with code. To change the model is a change of configuration. See [Cost](COST.md).
- **Trade-off:** they make more mistakes than a large model. In our test, Clairic missed about one result in five. So decision 4 is necessary.

## 4. No result is trusted without a check

- **What:** the code checks the turn, the owner and the date. It takes the quote from the database, so the model cannot invent it. Then Clef gives a confidence. Below 0.8, or without an owner, the result waits for a person.
- **Why:** a wrong date is worse than a missing action, because the user believes it.
- **By design:** the models have no tools. A sentence in a transcript cannot mark an action as done.
- **Trade-off:** more results wait for a person.

## 5. The extraction runs in a queue, one time

- **What:** the API saves a job and answers at once. A worker cuts a long transcript into parts and saves each part. The queue is pg-boss, in PostgreSQL.
- **Why:** the two-hour meeting takes minutes. A retry does not pay again for a saved part, and to open a page never calls the model.
- **Trade-off:** the model never sees a long meeting as a whole, so it can miss a decision that changes later. In production, the queue needs its own service.

## 6. What we left out

- **A real login:** a list of users replaces it. We kept the time for the access rules. This version must not hold real meetings.
- **The exercise data is in Git:** it is synthetic, and the application must start with it. Real meetings never go in Git.
