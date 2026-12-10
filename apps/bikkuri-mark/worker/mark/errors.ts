import { Data } from "effect";

export class MarkNotFoundError extends Data.TaggedError("MarkNotFoundError")<{
  id: string;
}> {}

export class MarkAlreadyRegisteredError extends Data.TaggedError("MarkAlreadyRegisteredError")<{
  id: string;
}> {}
