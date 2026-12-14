
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET(request: NextRequest) {
  const { origin } = new URL(request.url);
  const code = new URL(request.url).searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const supabase = await createClient();

  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/login?error=auth`);
  }

  const { data: role, error: roleError } =
    await supabase.rpc("get_my_role");

  console.log("LOGIN USER:", user.email);
  console.log("LOGIN ROLE:", role);
  console.log("ROLE ERROR:", roleError);

  if (roleError) {
    console.error("ROLE ERROR DETAILS:", roleError.message);
  }

  if (role === "admin" || role === "teacher") {
    return NextResponse.redirect(`${origin}/teacher`);
  }

  return NextResponse.redirect(`${origin}/student`);
}
