import OpenAI from "openai";
import {NextResponse} from "next/server";
import {z} from "zod";
const schema=z.object({question:z.string().trim().min(8).max(3000)});
export async function POST(request:Request){
 try{
  const parsed=schema.safeParse(await request.json());
  if(!parsed.success)return NextResponse.json({error:"Please enter a research question between 8 and 3,000 characters."},{status:400});
  if(!process.env.OPENAI_API_KEY)return NextResponse.json({error:"AI research is not configured yet. Add OPENAI_API_KEY as a server secret."},{status:503});
  const client=new OpenAI({apiKey:process.env.OPENAI_API_KEY});
  const result=await client.chat.completions.create({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",temperature:.4,messages:[{role:"system",content:"You are the INDUSTRYVERSE research assistant. Explain topics clearly. Distinguish facts from estimates. Never invent citations, statistics or current data. Flag information requiring current verification."},{role:"user",content:parsed.data.question}]});
  const answer=result.choices[0]?.message?.content?.trim();
  if(!answer)return NextResponse.json({error:"The research service returned an empty answer."},{status:502});
  return NextResponse.json({answer});
 }catch(error){console.error("Research API error:",error);return NextResponse.json({error:"Research could not be completed right now."},{status:500})}
}
