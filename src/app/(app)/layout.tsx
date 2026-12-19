import Shell from "@/components/shell";
import { supabaseServer } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
export default async function AppLayout({children}:{children:React.ReactNode}){
 const supabase=await supabaseServer();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 return <Shell>{children}</Shell>;
}
