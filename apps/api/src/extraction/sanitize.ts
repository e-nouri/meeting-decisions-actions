/**
 * One clean line. A line break in the transcript could look like a new turn, and a hidden character
 * could carry an order that nobody sees. We clean what goes to the model and what comes back.
 */
export const oneLine = (text: string) => text.normalize("NFC").replace(/[\p{C}\p{Z}\s]+/gu, " ").trim();
