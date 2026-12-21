# Protection specs

Each line becomes one test. The tests for 1 and 2 are in [meetings.test.ts](../apps/api/tests/routes/meetings.test.ts). The tests for 3, 4 and 5 are in [isolation.test.ts](../apps/api/tests/database/isolation.test.ts). The test for 6 is in [results.test.ts](../apps/api/tests/routes/results.test.ts). The others are not written yet.

| # | When | Then |
| --- | --- | --- |
| 1 | Inès opens `m-010`, a meeting of the other organization, by its ID | Not found, even though it was shared with her |
| 2 | Hugo opens `m-005`, the HR interview of a colleague, by its ID | Not found |
| 3 | A query forgets the organization filter | The database returns only the rows of the current organization |
| 4 | No organization is set | The database returns nothing |
| 5 | Two organizations use the same database connection, one after the other | The second sees nothing of the first |
| 6 | A user cannot open a meeting | They cannot see its decisions or actions either |
| 7 | A transcript gives orders to the model, as in `m-007` | No action changes status because of it |
| 8 | A request succeeds or fails | Logs and traces contain no transcript text |

"Not found" is the same answer as for a meeting that does not exist, so it does not reveal that the meeting is there.
