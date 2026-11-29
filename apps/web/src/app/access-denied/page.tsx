import { cookies } from "next/headers";
import Link from "next/link";
import { DENIED_EMAIL_COOKIE } from "../../auth";
import { Brand } from "../../components/brand";

export const dynamic = "force-dynamic";

export default async function AccessDeniedPage() {
  const email = (await cookies()).get(DENIED_EMAIL_COOKIE)?.value;
  return (
    <div className="signin">
      <div className="card signin-card">
        <Brand />
        <div className="signin-copy">
          <h1>Access denied</h1>
          <p>
            {email ? (
              <>
                Google has not verified <b>{email}</b>. Verify it with Google, then sign in again.
              </>
            ) : (
              "Google has not verified this account's email."
            )}{" "}
            Ask whoever runs Clauderon to add your email, then sign in again.
          </p>
        </div>
        <Link className="btn primary lg block" href="/sign-in">
          Use another Google account
        </Link>
      </div>
    </div>
  );
}
