import { NextResponse } from "next/server";
export async function GET(){return NextResponse.json({ok:true,service:"web-grafix-ai-interior-studio",time:new Date().toISOString()});}
