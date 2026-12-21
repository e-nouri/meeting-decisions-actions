// Runs in the "migrate" container, as the owner of the tables. It loads the exercise data once.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { openDatabase } from "./database.ts";
import { requireEnv } from "./env.ts";
import type { Prisma } from "./generated/prisma/client.ts";

const Organizations = z.array(z.strictObject({ id: z.string(), name: z.string(), sector: z.string() }));

const Users = z.array(
  z.strictObject({
    id: z.string(),
    organization_id: z.string(),
    name: z.string(),
    email: z.email(),
    title: z.string(),
    role: z.enum(["admin", "member"]),
  }),
);

const Meetings = z.array(
  z.strictObject({
    id: z.string(),
    organization_id: z.string(),
    title: z.string(),
    started_at: z.iso.datetime({ offset: true }),
    duration_minutes: z.int(),
    owner_id: z.string(),
    participant_ids: z.array(z.string()),
    external_participants: z.array(z.strictObject({ name: z.string(), company: z.string(), title: z.string() })),
    shared_with: z.array(z.string()),
    language: z.string(),
    source: z.enum(["assistant", "import"]),
    transcript: z.string(),
  }),
);

const Transcript = z.strictObject({
  meeting_id: z.string(),
  turns: z.array(z.strictObject({ speaker: z.string(), start: z.number(), end: z.number(), text: z.string() })),
});

const folder = requireEnv("DATA_DIR");
async function read<T>(schema: z.ZodType<T>, file: string): Promise<T> {
  return schema.parse(JSON.parse(await readFile(join(folder, file), "utf8")));
}

const database = openDatabase(requireEnv("MIGRATION_DATABASE_URL"));
try {
  if ((await database.organization.count()) > 0) {
    console.log("data already loaded");
  } else {
    const organizations = await read(Organizations, "organizations.json");
    const users = await read(Users, "users.json");
    const meetings = await read(Meetings, "meetings.json");
    const turns: Prisma.TurnCreateManyInput[] = [];
    for (const meeting of meetings) {
      const transcript = await read(Transcript, meeting.transcript);
      if (transcript.meeting_id !== meeting.id) throw new Error(`${meeting.transcript} is not for ${meeting.id}`);
      const { id: meetingId, organization_id: organizationId } = meeting;
      transcript.turns.forEach((turn, position) =>
        turns.push({
          meetingId,
          organizationId,
          position,
          speaker: turn.speaker,
          startSeconds: turn.start,
          endSeconds: turn.end,
          text: turn.text,
        }),
      );
    }
    // All or nothing: a failure in the middle leaves the database empty, and the next start tries again.
    await database.$transaction([
      database.organization.createMany({ data: organizations }),
      database.user.createMany({
        data: users.map(({ organization_id, ...user }) => ({ ...user, organizationId: organization_id })),
      }),
      database.meeting.createMany({
        data: meetings.map((meeting) => ({
          id: meeting.id,
          organizationId: meeting.organization_id,
          title: meeting.title,
          startedAt: meeting.started_at,
          durationMinutes: meeting.duration_minutes,
          ownerId: meeting.owner_id,
          externalParticipants: meeting.external_participants,
          languages: meeting.language.split(","),
          source: meeting.source,
        })),
      }),
      database.meetingParticipant.createMany({
        data: meetings.flatMap((meeting) =>
          meeting.participant_ids.map((userId) => ({
            meetingId: meeting.id,
            userId,
            organizationId: meeting.organization_id,
          })),
        ),
      }),
      database.meetingShare.createMany({
        data: meetings.flatMap((meeting) =>
          meeting.shared_with.map((userId) => ({
            meetingId: meeting.id,
            userId,
            organizationId: meeting.organization_id,
          })),
        ),
      }),
      database.turn.createMany({ data: turns }),
    ]);
    console.log(`loaded ${users.length} users, ${meetings.length} meetings, ${turns.length} turns`);
  }
} finally {
  await database.$disconnect();
}
