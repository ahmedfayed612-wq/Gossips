"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { rateLimit } from "@/lib/ratelimit";

type State = { error: string } | null;
const creds = z.object({ email: z.string().email().max(120), password: z.string().min(8).max(128), locale: z.enum(["ar", "en"]) });

export async function signInAction(_: State, form: FormData): Promise<State> {
  const parsed = creds.safeParse({ email: form.get("email"), password: form.get("password"), locale: form.get("locale") });
  if (!parsed.success) return { error: "invalid" };
  if (!(await rateLimit("signin", 10, 600, parsed.data.email.toLowerCase()))) return { error: "rate_limited" };
  const { error } = await auth().signIn.email({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { error: "invalid" };
  redirect(`/${parsed.data.locale}/admin`);
}

/**
 * Staff create their own login; it has NO access until the owner gives it a role
 * on the Staff screen. Customers never sign up.
 */
export async function signUpAction(_: State, form: FormData): Promise<State> {
  const parsed = creds.extend({ name: z.string().trim().min(1).max(60) }).safeParse({
    email: form.get("email"),
    password: form.get("password"),
    locale: form.get("locale"),
    name: form.get("name"),
  });
  if (!parsed.success) return { error: "invalid" };
  if (!(await rateLimit("signup", 5, 3600))) return { error: "rate_limited" };
  const { error } = await auth().signUp.email({ email: parsed.data.email, password: parsed.data.password, name: parsed.data.name });
  if (error) return { error: "taken" };
  redirect(`/${parsed.data.locale}/admin`);
}

export async function signOutAction(form: FormData) {
  await auth().signOut();
  const locale = form.get("locale") === "en" ? "en" : "ar";
  redirect(`/${locale}/admin/sign-in`);
}
