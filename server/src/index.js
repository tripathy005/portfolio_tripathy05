import mongoose from 'mongoose';
import fs from 'node:fs';
import {createApp} from './app.js';
import {Profile,Project} from './models.js';
const env=process.env;
if(!env.MONGODB_URI)throw Error('Set MONGODB_URI in server/.env');
if(env.NODE_ENV==='production'&&(!env.JWT_SECRET||env.JWT_SECRET.length<32||!env.ADMIN_EMAIL||!env.ADMIN_PASSWORD_HASH||!env.FRONTEND_ORIGIN))throw Error('Configure production authentication and FRONTEND_ORIGIN');
await mongoose.connect(env.MONGODB_URI);
const seed=JSON.parse(fs.readFileSync(new URL('../../shared/portfolio.json',import.meta.url),'utf8'));
const existing=await Profile.findOne({key:'main'});
if(!existing){await Promise.all(seed.projects.map(p=>Project.updateOne({slug:p.slug},{$setOnInsert:p},{upsert:true})));await Profile.updateOne({key:'main'},{$setOnInsert:{data:seed.profile}},{upsert:true})}
const app=createApp();app.listen(Number(env.PORT)||5000,()=>console.log('Portfolio API listening'));
