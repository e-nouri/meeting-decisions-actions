import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { MeetingDetails } from "@/meetings/meetings";
import { useAddResult, useChangeResult } from "@/results/change-results";
import { type Result, ResultKind } from "@/results/results";

// A select cannot have an empty value.
const NOBODY = "nobody";

type ResultFormProps = { meeting: MeetingDetails; kind: ResultKind; onClose: () => void };
type FormValues = { text: string; ownerId: string | null; dueDate: string | null };

/** The form to add a result, or to correct the one that it receives. */
export function ResultDialog({ result, ...props }: ResultFormProps & { result?: Result }) {
  return (
    <Dialog open onOpenChange={(isOpen) => !isOpen && props.onClose()}>
      <DialogContent aria-describedby={undefined}>
        {result ? <CorrectForm {...props} result={result} /> : <AddForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function AddForm(props: ResultFormProps) {
  const { mutate, isPending, isError } = useAddResult(props.meeting.id);
  const save = (values: FormValues) => mutate({ ...values, kind: props.kind }, { onSuccess: props.onClose });
  return <ResultForm {...props} title={`Add ${article[props.kind]}`} state={{ isPending, isError }} onSave={save} />;
}

function CorrectForm({ result, ...props }: ResultFormProps & { result: Result }) {
  const { mutate, isPending, isError } = useChangeResult(result.id);
  function save({ ownerId, ...values }: FormValues) {
    // The owner can be a name that is not a user. The API keeps it if the owner does not change.
    const hasNewOwner = ownerId !== (result.owner?.id ?? null);
    mutate({ ...values, ...(hasNewOwner && { ownerId }) }, { onSuccess: props.onClose });
  }
  const title = `Correct ${article[props.kind]}`;
  return <ResultForm {...props} result={result} title={title} state={{ isPending, isError }} onSave={save} />;
}

const article: Record<ResultKind, string> = { [ResultKind.Decision]: "a decision", [ResultKind.Action]: "an action" };

type FormProps = ResultFormProps & {
  title: string;
  result?: Result;
  state: { isPending: boolean; isError: boolean };
  onSave: (values: FormValues) => void;
};

function ResultForm({ meeting, kind, onClose, title, result, state, onSave }: FormProps) {
  const [text, setText] = useState(result?.text ?? "");
  const [ownerId, setOwnerId] = useState(result?.owner?.id ?? NOBODY);
  const [dueDate, setDueDate] = useState(result?.dueDate ?? "");
  const people = new Map([[meeting.ownerId, meeting.owner], ...meeting.participants.map(({ id, name }) => [id, name] as const)]);
  const nobody = result?.owner && !result.owner.id ? `${result.owner.name} (not a user)` : "No owner";

  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({ text, ownerId: ownerId === NOBODY ? null : ownerId, dueDate: dueDate || null });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="result-text">Text</FieldLabel>
          <Textarea
            id="result-text"
            required
            maxLength={1000}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </Field>
        {kind === ResultKind.Action && (
          <>
            <Field>
              <FieldLabel htmlFor="result-owner">Owner</FieldLabel>
              <Select value={ownerId} onValueChange={setOwnerId}>
                <SelectTrigger id="result-owner" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NOBODY}>{nobody}</SelectItem>
                  {[...people].map(([id, name]) => (
                    <SelectItem key={id} value={id}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="result-date">Due date</FieldLabel>
              <Input
                id="result-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </Field>
          </>
        )}
        {state.isError && <FieldError>The change is not saved. Try again.</FieldError>}
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={state.isPending || !text.trim()}>
          Save
        </Button>
      </DialogFooter>
    </form>
  );
}
