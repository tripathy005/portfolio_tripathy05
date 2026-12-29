import mongoose from 'mongoose';
import fs from 'node:fs';
import {createApp} from './app.js';
import {Profile,Project} from './models.js';
const env=process.env;
if(!env.MONGODB_URI)throw Error('Set MONGODB_URI in server/.env');
if(env.NODE_ENV==='production'&&(!env.JWT_SECRET||env.JWT_SECRET.length<32||!env.ADMIN_EMAIL||!env.ADMIN_PASSWORD_HASH||!env.FRONTEND_ORIGIN))throw Error('Configure production authentication and FRONTEND_ORIGIN');
const startupStartedAt=Date.now();
console.info('Portfolio startup: connecting to MongoDB');
await mongoose.connect(env.MONGODB_URI);
console.info('Portfolio startup: MongoDB connected', {elapsedMs:Date.now()-startupStartedAt});
const seed=JSON.parse(fs.readFileSync(new URL('../../shared/portfolio.json',import.meta.url),'utf8'));
const existing=await Profile.findOne({key:'main'});
if(!existing){await Promise.all(seed.projects.map(p=>Project.updateOne({slug:p.slug},{$setOnInsert:p},{upsert:true})));await Profile.updateOne({key:'main'},{$setOnInsert:{data:seed.profile}},{upsert:true})}
console.info('Portfolio startup: initial data ready', {elapsedMs:Date.now()-startupStartedAt});
const app=createApp();app.listen(Number(env.PORT)||5000,()=>console.log('Portfolio API listening', {elapsedMs:Date.now()-startupStartedAt}));
