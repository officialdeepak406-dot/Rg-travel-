const crypto = require("crypto");
const COOKIE = "rg_admin_session";
function equal(a,b){const x=Buffer.from(String(a||"")),y=Buffer.from(String(b||""));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function authorized(req){
  const raw=(req.headers.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(COOKIE+"="));
  if(!raw)return false;
  const p=decodeURIComponent(raw.slice(COOKIE.length+1)).split(".");
  if(p.length!==3||!/^\d+$/.test(p[1])||Number(p[1])<Date.now()/1000)return false;
  const expected=crypto.createHmac("sha256",process.env.ADMIN_SESSION_SECRET||"").update(p[0]+"."+p[1]).digest("hex");
  return equal(p[2],expected)&&equal(p[0],process.env.ADMIN_USERNAME);
}
function config(){const owner=process.env.GITHUB_OWNER,repo=process.env.GITHUB_REPO,branch=process.env.GITHUB_BRANCH||"main",token=process.env.GITHUB_TOKEN;if(!owner||!repo||!token)throw new Error("GitHub publishing is not configured. Check GITHUB_OWNER, GITHUB_REPO and GITHUB_TOKEN in Vercel.");return{owner,repo,branch,token}}
async function github(path,options={}){const c=config();const r=await fetch("https://api.github.com/repos/"+c.owner+"/"+c.repo+"/contents/"+path,{...options,headers:{"Authorization":"Bearer "+c.token,"Accept":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json",...(options.headers||{})}});const data=await r.json().catch(()=>({}));if(!r.ok)throw new Error(data.message||"GitHub request failed ("+r.status+")");return data}
module.exports=async function(req,res){
 res.setHeader("Cache-Control","no-store");
 if(!authorized(req))return res.status(401).json({error:"Please sign in again."});
 try{
  if(req.method==="GET"){
   const f=await github("data/site-content.json");
   return res.status(200).json({content:JSON.parse(Buffer.from(f.content,"base64").toString("utf8")),sha:f.sha});
  }
  if(req.method==="PUT"){
   const body=req.body||{};
   if(!body.content||typeof body.content!=="object")return res.status(400).json({error:"Content is missing."});
   const current=await github("data/site-content.json");
   const c=config();
   const saved=await github("data/site-content.json",{method:"PUT",body:JSON.stringify({message:"Update website content from RG admin portal",content:Buffer.from(JSON.stringify(body.content,null,2)+"\n").toString("base64"),sha:current.sha,branch:c.branch})});
   return res.status(200).json({ok:true,commit:saved.commit&&saved.commit.sha});
  }
  return res.status(405).json({error:"Method not allowed"});
 }catch(e){return res.status(500).json({error:e.message||"Could not publish website content."})}
};