import { orgRedirect } from "../../../server/runtime";

/** The Allowlist page became the Members page; old links still land there. */
export default async function AllowlistPage() {
  await orgRedirect("/members");
}
