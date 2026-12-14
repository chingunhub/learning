import type { Server } from 'node:http';
export type CourtBundle = {source:string;file?:string};
export function installCourts(server:Server,lookup:(key:string)=>CourtBundle|undefined):{
  close:()=>void;
  size:()=>number;
};
