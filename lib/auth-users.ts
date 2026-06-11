import type { User } from "@supabase/supabase-js";
import type { createAdminClient } from "@/app/api/_lib/supabase-admin";

type AdminClient = ReturnType<typeof createAdminClient>;

export async function findUserByEmail(
  supabase: AdminClient,
  email: string,
): Promise<User | null> {
  const normalized = email.trim().toLowerCase();
  let page = 1;

  while (page <= 10) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage: 200,
    });

    if (error) throw error;

    const found = data.users.find(
      (user) => user.email?.toLowerCase() === normalized,
    );

    if (found) return found;
    if (data.users.length < 200) break;
    page += 1;
  }

  return null;
}
