// Admin app के अंदर से ही किसी को access देना या हटाना
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: cors });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const db = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const jwt = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
  const {
    data: { user },
  } = await db.auth.getUser(jwt);
  if (!user) return reply({ error: "Login करें" }, 401);
  const { data: me } = await db
    .from("members")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (me?.role !== "admin")
    return reply({ error: "Only the admin can do it" }, 403);

  const { action, email, password, role, userId } = await req.json();

  if (action === "add") {
    if (
      !email ||
      String(password).length < 8 ||
      !["admin", "viewer"].includes(role)
    ) {
      return reply(
        {
          error:
            "I need an email, a password of at least 8 characters, and a role.",
        },
        400,
      );
    }
    const { data, error } = await db.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error) return reply({ error: error.message }, 400);
    const ins = await db
      .from("members")
      .insert({ user_id: data.user.id, email: data.user.email, role });
    if (ins.error) {
      await db.auth.admin.deleteUser(data.user.id);
      return reply({ error: ins.error.message }, 400);
    }
    return reply({ ok: true });
  }

  if (action === "remove") {
    if (userId === user.id)
      return reply({ error: "You cannot remove yourself" }, 400);
    const { error } = await db.auth.admin.deleteUser(userId); // members row अपने आप हटती है
    return error ? reply({ error: error.message }, 400) : reply({ ok: true });
  }

  return reply({ error: "Unknown action" }, 400);
});
