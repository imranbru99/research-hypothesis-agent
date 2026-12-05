import type { Metadata } from "next";
import { ActionForm } from "@/components/action-form";
import { Field, QueryBanner, TextArea } from "@/components/ui";
import { readQuery } from "@/lib/query";
import { sendContact } from "@/server/site-actions";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await readQuery(searchParams);
  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <p className="eyebrow">Contact</p>
      <h1 className="mt-2 text-5xl">Write the lab</h1>
      <p className="mt-3 text-muted">
        Questions about a methods course, a shared bench, or the generator flag land in the admin message list. This form
        does not start a draft.
      </p>
      <div className="mt-6">
        <QueryBanner notice={query.notice} error={query.error} />
        <ActionForm action={sendContact} submitLabel="Send message">
          <Field label="Name or office" name="name" required autoComplete="name" />
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Subject" name="subject" required />
          <TextArea label="Message" name="message" required rows={6} />
          <div className="hidden" aria-hidden="true">
            <label htmlFor="company">Company</label>
            <input id="company" name="company" tabIndex={-1} autoComplete="off" />
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
