import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PERMISSION_KEYS = [
  "can_view_students",
  "can_check_actions",
  "can_send_whatsapp",
  "can_view_full_phone",
  "can_edit_phone",
  "can_import_massar",
  "can_delete_students",
  "can_manage_templates",
  "can_view_history",
  "can_export_history",
  "can_delete_logs",
  "can_manage_settings",
  "can_manage_users",
] as const;

type PermKey = (typeof PERMISSION_KEYS)[number];

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function sanitizePermissions(input: Record<string, unknown> | undefined, isDirector: boolean) {
  const result: Record<PermKey, boolean> = {} as Record<PermKey, boolean>;
  for (const key of PERMISSION_KEYS) {
    result[key] = isDirector ? true : Boolean(input?.[key]);
  }
  return result;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return json({ error: "Method not allowed" }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Server configuration error" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    // 1) Public check: is the initial Director account already created?
    if (action === "status") {
      const { count, error } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_director", true);
      if (error) return json({ error: error.message }, 500);
      return json({ bootstrapped: (count ?? 0) > 0 });
    }

    // 2) One-time bootstrap: create the FIRST Director account ONLY when none exists
    if (action === "bootstrap") {
      const { count, error: countErr } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_director", true);
      if (countErr) return json({ error: countErr.message }, 500);
      if ((count ?? 0) > 0) {
        return json({ error: "Application is already initialized" }, 403);
      }

      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      const fullName = String(body?.full_name ?? "").trim();
      const schoolNameAr = String(body?.school_name_ar ?? "").trim();
      const schoolNameFr = String(body?.school_name_fr ?? "").trim();

      if (!email || !email.includes("@")) return json({ error: "Valid email required" }, 400);
      if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
      if (!fullName) return json({ error: "Full name required" }, 400);

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: "director" },
      });
      if (createErr || !created.user) {
        return json({ error: createErr?.message ?? "Could not create director user" }, 400);
      }

      const allPerms = sanitizePermissions(undefined, true);
      const { error: profErr } = await admin.from("profiles").insert({
        id: created.user.id,
        email,
        full_name: fullName,
        job_title: "مدير المؤسسة",
        is_director: true,
        is_active: true,
        ...allPerms,
      });

      if (profErr) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: profErr.message }, 500);
      }

      if (schoolNameAr || schoolNameFr) {
        await admin
          .from("app_settings")
          .update({
            ...(schoolNameAr ? { school_name_ar: schoolNameAr } : {}),
            ...(schoolNameFr ? { school_name_fr: schoolNameFr } : {}),
            updated_at: new Date().toISOString(),
          })
          .eq("id", 1);
      }

      await admin.from("audit_logs").insert({
        actor_id: created.user.id,
        actor_name: fullName,
        action: "BOOTSTRAP_DIRECTOR",
        target_type: "profile",
        target_id: created.user.id,
        details: { email },
      });

      return json({ ok: true, user_id: created.user.id });
    }

    // 3) All other actions require an authenticated active user with can_manage_users (or is_director)
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    if (!token) {
      return json({ error: "Missing authorization token" }, 401);
    }

    const { data: callerData, error: callerErr } = await admin.auth.getUser(token);
    if (callerErr || !callerData.user) {
      return json({ error: "Invalid or expired session" }, 401);
    }

    const { data: callerProfile, error: cpErr } = await admin
      .from("profiles")
      .select("*")
      .eq("id", callerData.user.id)
      .single();

    if (cpErr || !callerProfile || !callerProfile.is_active) {
      return json({ error: "Account is inactive or not found" }, 403);
    }
    if (!callerProfile.is_director && !callerProfile.can_manage_users) {
      return json({ error: "Insufficient permissions" }, 403);
    }

    // CREATE STAFF USER
    if (action === "create_user") {
      const email = String(body?.email ?? "").trim().toLowerCase();
      const password = String(body?.password ?? "");
      const fullName = String(body?.full_name ?? "").trim();
      const jobTitle = String(body?.job_title ?? "إطار إداري").trim() || "إطار إداري";
      const makeDirector = Boolean(body?.is_director) && Boolean(callerProfile.is_director);

      if (!email || !email.includes("@")) return json({ error: "Valid email required" }, 400);
      if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
      if (!fullName) return json({ error: "Full name required" }, 400);

      const { data: created, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        app_metadata: { role: makeDirector ? "director" : "staff" },
      });
      if (createErr || !created.user) {
        return json({ error: createErr?.message ?? "Could not create user" }, 400);
      }

      const perms = sanitizePermissions(body?.permissions, makeDirector);
      const { data: insertedProfile, error: profErr } = await admin
        .from("profiles")
        .insert({
          id: created.user.id,
          email,
          full_name: fullName,
          job_title: jobTitle,
          is_director: makeDirector,
          is_active: true,
          ...perms,
        })
        .select()
        .single();

      if (profErr) {
        await admin.auth.admin.deleteUser(created.user.id);
        return json({ error: profErr.message }, 500);
      }

      await admin.from("audit_logs").insert({
        actor_id: callerProfile.id,
        actor_name: callerProfile.full_name,
        action: "CREATE_USER",
        target_type: "profile",
        target_id: created.user.id,
        details: { email, full_name: fullName, job_title: jobTitle, is_director: makeDirector },
      });

      return json({ ok: true, profile: insertedProfile });
    }

    // UPDATE USER / PERMISSIONS / ACTIVE STATE
    if (action === "update_user") {
      const targetId = String(body?.user_id ?? "");
      if (!targetId) return json({ error: "user_id required" }, 400);

      const { data: target, error: tErr } = await admin
        .from("profiles")
        .select("*")
        .eq("id", targetId)
        .single();
      if (tErr || !target) return json({ error: "User not found" }, 404);

      if (target.is_director && !callerProfile.is_director) {
        return json({ error: "Only a director can modify a director account" }, 403);
      }

      const nextActive = typeof body?.is_active === "boolean" ? body.is_active : target.is_active;
      const nextDirector =
        typeof body?.is_director === "boolean" && callerProfile.is_director
          ? body.is_director
          : target.is_director;

      // Prevent removing or deactivating the last active director
      if (target.is_director && (!nextActive || !nextDirector)) {
        const { count } = await admin
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("is_director", true)
          .eq("is_active", true);
        if ((count ?? 0) <= 1) {
          return json({ error: "Cannot disable or demote the last active director" }, 400);
        }
      }

      const updatePayload: Record<string, unknown> = {
        full_name: String(body?.full_name ?? target.full_name).trim() || target.full_name,
        job_title: String(body?.job_title ?? target.job_title).trim() || target.job_title,
        is_active: nextActive,
        is_director: nextDirector,
        updated_at: new Date().toISOString(),
      };

      if (body?.permissions && typeof body.permissions === "object") {
        Object.assign(updatePayload, sanitizePermissions(body.permissions, nextDirector));
      } else if (nextDirector) {
        Object.assign(updatePayload, sanitizePermissions(undefined, true));
      }

      const { data: updated, error: updErr } = await admin
        .from("profiles")
        .update(updatePayload)
        .eq("id", targetId)
        .select()
        .single();
      if (updErr) return json({ error: updErr.message }, 500);

      // Revoke sessions & ban immediately if deactivated; unban if reactivated
      if (typeof body?.is_active === "boolean") {
        if (!nextActive) {
          await admin.auth.admin.updateUserById(targetId, { ban_duration: "876000h" });
          await admin.auth.admin.signOut(targetId, "global").catch(() => {});
        } else {
          await admin.auth.admin.updateUserById(targetId, { ban_duration: "none" });
        }
      }

      await admin.from("audit_logs").insert({
        actor_id: callerProfile.id,
        actor_name: callerProfile.full_name,
        action: "UPDATE_USER",
        target_type: "profile",
        target_id: targetId,
        details: {
          email: target.email,
          is_active: nextActive,
          is_director: nextDirector,
        },
      });

      return json({ ok: true, profile: updated });
    }

    // RESET PASSWORD
    if (action === "reset_password") {
      const targetId = String(body?.user_id ?? "");
      const newPassword = String(body?.password ?? "");
      if (!targetId) return json({ error: "user_id required" }, 400);
      if (newPassword.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);

      const { data: target } = await admin.from("profiles").select("id, email, is_director").eq("id", targetId).single();
      if (!target) return json({ error: "User not found" }, 404);
      if (target.is_director && !callerProfile.is_director) {
        return json({ error: "Only a director can reset a director password" }, 403);
      }

      const { error: pwErr } = await admin.auth.admin.updateUserById(targetId, {
        password: newPassword,
      });
      if (pwErr) return json({ error: pwErr.message }, 400);

      await admin.from("audit_logs").insert({
        actor_id: callerProfile.id,
        actor_name: callerProfile.full_name,
        action: "RESET_PASSWORD",
        target_type: "profile",
        target_id: targetId,
        details: { email: target.email },
      });

      return json({ ok: true });
    }

    // DELETE USER
    if (action === "delete_user") {
      const targetId = String(body?.user_id ?? "");
      if (!targetId) return json({ error: "user_id required" }, 400);
      if (targetId === callerProfile.id) {
        return json({ error: "You cannot delete your own account" }, 400);
      }

      const { data: target } = await admin.from("profiles").select("id, email, full_name, is_director").eq("id", targetId).single();
      if (!target) return json({ error: "User not found" }, 404);
      if (target.is_director && !callerProfile.is_director) {
        return json({ error: "Only a director can delete a director account" }, 403);
      }
      if (target.is_director) {
        const { count } = await admin
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("is_director", true);
        if ((count ?? 0) <= 1) {
          return json({ error: "Cannot delete the last director" }, 400);
        }
      }

      await admin.auth.admin.signOut(targetId, "global").catch(() => {});
      const { error: delErr } = await admin.auth.admin.deleteUser(targetId);
      if (delErr) return json({ error: delErr.message }, 400);

      await admin.from("audit_logs").insert({
        actor_id: callerProfile.id,
        actor_name: callerProfile.full_name,
        action: "DELETE_USER",
        target_type: "profile",
        target_id: targetId,
        details: { email: target.email, full_name: target.full_name },
      });

      return json({ ok: true });
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error" }, 500);
  }
});
