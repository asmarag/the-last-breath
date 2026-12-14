
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  const code = new URL(request.url).searchParams.get("code");

  if (code) {
    const supabase = await createClient();

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        const { data: sessionData } =
          await supabase.auth.getSession();

        const { data: role, error: roleError } =
          await supabase.rpc("get_my_role");

        console.log("USER ID:", user.id);
        console.log("SESSION USER ID:", sessionData.session?.user.id);
        console.log("LOGIN ROLE:", role);
        console.log("ROLE ERROR:", roleError);

        console.log("LOGIN USER:", user.email);
        console.log("LOGIN ROLE:", role);
        console.log("ROLE ERROR:", roleError);

        if (role === "admin" || role === "teacher") {
          return NextResponse.redirect(`${origin}/teacher`);
        }

        return NextResponse.redirect(`${origin}/student`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
