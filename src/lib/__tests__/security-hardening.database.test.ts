import { afterAll, describe, expect, it } from "vitest";
import postgres from "postgres";

const url = process.env["SUPABASE_DB_URL"];
const db = url ? postgres(url, { max: 1, prepare: false }) : null;
afterAll(async () => { if (db) await db.end(); });

// No public-table writes, accounts, uploads, payment calls or emails.
// Migration 0027 also ran these guards with real auth.uid()/auth.role() in
// privileged temporary fixtures. Here the restricted test role substitutes
// only those two auth readers, leaving the installed trigger logic intact.
async function fixture(check: (tx: postgres.TransactionSql, customer: string, provider: string) => Promise<void>) {
  if (!db) throw new Error("Database test connection unavailable");
  const customer = crypto.randomUUID();
  const provider = crypto.randomUUID();
  try {
    await db.begin(async (tx) => {
      for (const name of ["guard_provider_job_update", "guard_customer_quote_update"]) {
        const [row] = await tx`SELECT pg_get_functiondef(oid) AS definition FROM pg_proc WHERE oid=to_regprocedure(${`public.${name}()`})`;
        if (typeof row?.definition !== "string") throw new Error(`Missing installed guard: ${name}`);
        const definition = row.definition
          .replace(`FUNCTION public.${name}()`, `FUNCTION pg_temp.${name}()`)
          .replaceAll("auth.role()", "current_setting('request.jwt.claim.role',true)")
          .replaceAll("auth.uid()", "NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid");
        await tx.unsafe(definition);
      }
      await tx.unsafe("CREATE TEMP TABLE guard_jobs (LIKE public.service_requests INCLUDING DEFAULTS) ON COMMIT DROP");
      await tx.unsafe("CREATE TEMP TABLE guard_quotes (LIKE public.provider_quotes INCLUDING DEFAULTS) ON COMMIT DROP");
      await tx.unsafe("CREATE TRIGGER guard_job BEFORE UPDATE ON guard_jobs FOR EACH ROW EXECUTE FUNCTION pg_temp.guard_provider_job_update()");
      await tx.unsafe("CREATE TRIGGER guard_quote BEFORE UPDATE ON guard_quotes FOR EACH ROW EXECUTE FUNCTION pg_temp.guard_customer_quote_update()");
      await tx`INSERT INTO guard_jobs(customer_id,category_slug,category_label,problem_statement,scope_of_work,safety_steps,urgency,estimated_minutes,expected_price_low,expected_price_high,customer_note,service_address,status) VALUES(${customer},'plumbing','Plumbing','Leak',ARRAY['Repair'],ARRAY['Water off'],'soon',60,100,200,'','Test address','booked')`;
      await tx`INSERT INTO guard_quotes(job_id,provider_id,provider_name_snapshot,price,earliest_availability,included_work,warranty,status) VALUES(gen_random_uuid(),${provider},'Synthetic Pro',150,'Tomorrow',ARRAY['Repair'],'30 days','pending')`;
      await tx`SELECT set_config('request.jwt.claim.role','authenticated',true),set_config('request.jwt.claim.sub',${provider},true)`;
      await check(tx, customer, provider);
      throw new Error("ROLLBACK_SECURITY_FIXTURE");
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "ROLLBACK_SECURITY_FIXTURE") throw error;
  }
}

async function mediaFixture(check: (tx: postgres.TransactionSql, customer: string, provider: string) => Promise<void>) {
  if (!db) throw new Error("Database test connection unavailable");
  const customer = crypto.randomUUID();
  const provider = crypto.randomUUID();
  const job = crypto.randomUUID();
  try {
    await db.begin(async (tx) => {
      await tx.unsafe("CREATE TEMP TABLE media_jobs (LIKE public.service_requests INCLUDING DEFAULTS) ON COMMIT DROP");
      await tx.unsafe("CREATE TEMP TABLE media_bookings (LIKE public.bookings INCLUDING DEFAULTS) ON COMMIT DROP");
      await tx.unsafe("CREATE TEMP TABLE media_documents (LIKE public.job_documents INCLUDING DEFAULTS) ON COMMIT DROP");
      const [row] = await tx`SELECT pg_get_functiondef('public.can_read_booked_job_media(text)'::regprocedure) AS definition`;
      if (typeof row?.definition !== "string") throw new Error("Installed media helper unavailable");
      await tx.unsafe(row.definition
        .replace("FUNCTION public.can_read_booked_job_media", "FUNCTION pg_temp.can_read_booked_job_media")
        .replaceAll("public.bookings", "pg_temp.media_bookings")
        .replaceAll("public.service_requests", "pg_temp.media_jobs")
        .replaceAll("public.job_documents", "pg_temp.media_documents")
        .replaceAll("auth.uid()", "NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid"));
      await tx`INSERT INTO media_jobs(id,customer_id,category_slug,category_label,problem_statement,scope_of_work,safety_steps,urgency,estimated_minutes,expected_price_low,expected_price_high,customer_note,service_address,before_image_path,after_image_path) VALUES(${job},${customer},'plumbing','Plumbing','Leak',ARRAY['Repair'],ARRAY['Water off'],'soon',60,100,200,'','Test address',${`${customer}/before.jpg`},${`${provider}/after.jpg`})`;
      await tx`INSERT INTO media_bookings(customer_id,provider_id,service,service_address,scheduled_date,scheduled_time,job_id,service_request_id,status) VALUES(${customer},${provider},'Plumbing','Test address','2030-01-01','10:00',${job},${job},'confirmed')`;
      await tx`INSERT INTO media_documents(job_id,customer_id,kind,title,storage_path) VALUES(${job},${customer},'before_photo','Linked photo',${`${customer}/document.jpg`})`;
      await tx`SELECT set_config('request.jwt.claim.sub',${provider},true)`;
      await check(tx, customer, provider);
      throw new Error("ROLLBACK_SECURITY_FIXTURE");
    });
  } catch (error) {
    if (!(error instanceof Error) || error.message !== "ROLLBACK_SECURITY_FIXTURE") throw error;
  }
}

describe.skipIf(!db)("applied database security hardening", () => {
  it("customers and anonymous callers cannot delete bookings, including pending ones", async () => {
    if (!db) throw new Error("Database unavailable");
    const [row] = await db`SELECT has_table_privilege('authenticated','public.bookings','DELETE') AS customer_delete,has_table_privilege('anon','public.bookings','DELETE') AS anon_delete,(SELECT count(*)::int FROM pg_policies WHERE schemaname='public' AND tablename='bookings' AND cmd='DELETE') AS policies`;
    expect(row).toEqual({ customer_delete: false, anon_delete: false, policies: 0 });
  });

  it("public listings remain readable but phone and internal claim time do not", async () => {
    if (!db) throw new Error("Database unavailable");
    for (const role of ["anon", "authenticated"]) {
      const [row] = await db`SELECT has_column_privilege(${role},'public.provider_profiles','phone','SELECT') AS phone,has_column_privilege(${role},'public.provider_profiles','interest_claimed_at','SELECT') AS claim,has_column_privilege(${role},'public.provider_profiles','business_name','SELECT') AS listing,has_column_privilege(${role},'public.provider_profiles','created_at','SELECT') AS ordering`;
      expect(row).toEqual({ phone: false, claim: false, listing: true, ordering: true });
    }
  });

  it("owner and admin phone readers remain authenticated, never anonymous", async () => {
    if (!db) throw new Error("Database unavailable");
    const [row] = await db`SELECT has_function_privilege('authenticated','public.get_my_provider_profile()','EXECUTE') AS owner,has_function_privilege('anon','public.get_my_provider_profile()','EXECUTE') AS anon_owner,has_function_privilege('authenticated','public.admin_list_providers()','EXECUTE') AS admin,has_function_privilege('anon','public.admin_list_providers()','EXECUTE') AS anon_admin`;
    expect(row).toEqual({ owner: true, anon_owner: false, admin: true, anon_admin: false });
  });

  const protectedJobEdits = [
    "customer_id=gen_random_uuid()", "category_slug='cleaning'", "category_label='Cleaning'",
    "problem_statement='Changed'", "scope_of_work=ARRAY['Changed']", "safety_steps=ARRAY['Changed']",
    "service_address='Changed'", "contact_phone='123'", "verification_status='appears_completed'",
    "verification_note='Verified'", "verified_at=now()", "accepted_quote_id=gen_random_uuid()",
    "expected_price_low=1", "expected_price_high=1", "currency='eur'", "id=gen_random_uuid()",
    "customer_note='Changed'", "created_at=now()+interval '1 day'", "updated_at=now()+interval '1 day'",
  ];
  it.each(protectedJobEdits)("booked providers cannot edit %s", async (patch) => fixture(async (tx) => {
    await expect(tx.savepoint((savepoint) => savepoint.unsafe(`UPDATE guard_jobs SET ${patch}`))).rejects.toMatchObject({ code: "42501" });
  }));

  it("provider progress and owned after-photo uploads work without self-verification", async () => fixture(async (tx, _customer, provider) => {
    await tx`UPDATE guard_jobs SET status='in_progress'`;
    await tx`UPDATE guard_jobs SET status='needs_verification',after_image_path=${`${provider}/after.jpg`},completed_at=now(),warranty_notes='30 days'`;
    const [row] = await tx`SELECT status,after_image_path,warranty_notes,verification_status FROM guard_jobs`;
    expect(row).toEqual({ status: "needs_verification", after_image_path: `${provider}/after.jpg`, warranty_notes: "30 days", verification_status: "not_started" });
    await expect(tx.savepoint((savepoint) => savepoint`UPDATE guard_jobs SET status='completed'`)).rejects.toMatchObject({ code: "42501" });
  }));

  it("providers cannot attach another user's after-photo or complete a booked job", async () => fixture(async (tx, customer) => {
    await expect(tx.savepoint((savepoint) => savepoint`UPDATE guard_jobs SET after_image_path=${`${customer}/other.jpg`}`)).rejects.toMatchObject({ code: "42501" });
    await expect(tx.savepoint((savepoint) => savepoint`UPDATE guard_jobs SET completed_at=now()`)).rejects.toMatchObject({ code: "42501" });
  }));

  const protectedQuoteEdits = [
    "price=1", "currency='eur'", "provider_id=gen_random_uuid()", "job_id=gen_random_uuid()",
    "provider_name_snapshot='Changed'", "included_work=ARRAY['Changed']", "warranty='Changed'",
    "earliest_availability='Changed'", "notes='Changed'", "is_demo=true", "id=gen_random_uuid()",
    "created_at=now()+interval '1 day'", "updated_at=now()+interval '1 day'",
  ];
  it.each(protectedQuoteEdits)("customers cannot edit quote %s", async (patch) => fixture(async (tx, customer) => {
    await tx`SELECT set_config('request.jwt.claim.sub',${customer},true)`;
    await expect(tx.savepoint((savepoint) => savepoint.unsafe(`UPDATE guard_quotes SET ${patch}`))).rejects.toMatchObject({ code: "42501" });
  }));

  it("customers can accept/decline/reselect a quote but cannot withdraw it", async () => fixture(async (tx, customer) => {
    await tx`SELECT set_config('request.jwt.claim.sub',${customer},true)`;
    await tx`UPDATE guard_quotes SET status='accepted'`;
    await tx`UPDATE guard_quotes SET status='declined'`;
    await tx`UPDATE guard_quotes SET status='accepted'`;
    const [row] = await tx`SELECT status,price FROM guard_quotes`;
    expect(row?.status).toBe("accepted");
    expect(Number(row?.price)).toBe(150);
    await expect(tx.savepoint((savepoint) => savepoint`UPDATE guard_quotes SET status='withdrawn'`)).rejects.toMatchObject({ code: "42501" });
  }));

  it("customers retain job editing and provider/server quote terms remain writable", async () => fixture(async (tx, customer, provider) => {
    await tx`SELECT set_config('request.jwt.claim.sub',${customer},true)`;
    await tx`UPDATE guard_jobs SET problem_statement='Customer edit',verification_status='appears_completed',status='completed'`;
    await tx`SELECT set_config('request.jwt.claim.sub',${provider},true)`;
    await tx`UPDATE guard_quotes SET notes='Provider terms'`;
    await tx`SELECT set_config('request.jwt.claim.role','service_role',true)`;
    await tx`UPDATE guard_jobs SET status='booked',status_before_booking='diagnosed'`;
    const [row] = await tx`SELECT status,status_before_booking,problem_statement FROM guard_jobs`;
    expect(row).toEqual({ status: "booked", status_before_booking: "diagnosed", problem_statement: "Customer edit" });
  }));

  it("job-media is private, capped at 10 MB and restricted to supported images", async () => {
    if (!db) throw new Error("Database unavailable");
    const [row] = await db`SELECT public,file_size_limit,allowed_mime_types FROM storage.buckets WHERE id='job-media'`;
    expect(row?.public).toBe(false);
    expect(Number(row?.file_size_limit)).toBe(10 * 1024 * 1024);
    expect(row?.allowed_mime_types).toEqual(["image/jpeg", "image/png", "image/webp", "image/heic"]);
  });

  it("booked media helper is authenticated-only and original folder policies remain", async () => {
    if (!db) throw new Error("Database unavailable");
    const [row] = await db`SELECT has_function_privilege('anon','public.can_read_booked_job_media(text)','EXECUTE') AS anon,has_function_privilege('authenticated','public.can_read_booked_job_media(text)','EXECUTE') AS authenticated,(SELECT count(*)::int FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname IN ('Users read own job media','Users upload own job media','Users update own job media','Users delete own job media')) AS folder_policies`;
    expect(row).toEqual({ anon: false, authenticated: true, folder_policies: 4 });
  });

  it("assigned providers can read exact before, after and linked document photos", async () => mediaFixture(async (tx, customer, provider) => {
    for (const path of [`${customer}/before.jpg`, `${provider}/after.jpg`, `${customer}/document.jpg`]) {
      const [row] = await tx`SELECT pg_temp.can_read_booked_job_media(${path}) AS allowed`;
      expect(row?.allowed).toBe(true);
    }
  }));

  it("a booking does not expose unlinked photos or third-party folders", async () => mediaFixture(async (tx, customer) => {
    const [unlinked] = await tx`SELECT pg_temp.can_read_booked_job_media(${`${customer}/unlinked.jpg`}) AS allowed`;
    expect(unlinked?.allowed).toBe(false);
    const foreignPath = `${crypto.randomUUID()}/foreign.jpg`;
    await tx`UPDATE media_jobs SET before_image_path=${foreignPath}`;
    const [foreign] = await tx`SELECT pg_temp.can_read_booked_job_media(${foreignPath}) AS allowed`;
    expect(foreign?.allowed).toBe(false);
  }));

  it("other providers, anonymous callers and cancelled bookings cannot read job photos", async () => mediaFixture(async (tx, customer, provider) => {
    for (const subject of [crypto.randomUUID(), ""]) {
      await tx`SELECT set_config('request.jwt.claim.sub',${subject},true)`;
      const [row] = await tx`SELECT pg_temp.can_read_booked_job_media(${`${customer}/before.jpg`}) AS allowed`;
      expect(row?.allowed).toBe(false);
    }
    await tx`SELECT set_config('request.jwt.claim.sub',${provider},true)`;
    await tx`UPDATE media_bookings SET status='cancelled'`;
    const [cancelled] = await tx`SELECT pg_temp.can_read_booked_job_media(${`${customer}/before.jpg`}) AS allowed`;
    expect(cancelled?.allowed).toBe(false);
  }));

  it("media booking links must resolve to the same customer's job", async () => mediaFixture(async (tx, customer) => {
    await tx`UPDATE media_bookings SET customer_id=gen_random_uuid()`;
    const [row] = await tx`SELECT pg_temp.can_read_booked_job_media(${`${customer}/before.jpg`}) AS allowed`;
    expect(row?.allowed).toBe(false);
  }));
});