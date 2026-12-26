import {isLocale, LOCALES} from '@/lib/i18n';
import {recordStream} from '@/lib/record-stream';

export const dynamic='force-static';
export const generateStaticParams=()=>LOCALES.map(locale=>({locale}));

export async function GET(_request:Request,{params}:{params:Promise<{locale:string}>}){
  const {locale}=await params;
  if(!isLocale(locale))return new Response(null,{status:404});
  return Response.json(recordStream(locale));
}
