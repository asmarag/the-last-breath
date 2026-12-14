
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
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();
        console.log("LOGIN USER:", user.email);
        console.log("LOGIN PROFILE:", profile);
        if (profile?.role === "admin" || profile?.role === "teacher") {
          return NextResponse.redirect(`${origin}/teacher`);
        }

        return NextResponse.redirect(`${origin}/student`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
