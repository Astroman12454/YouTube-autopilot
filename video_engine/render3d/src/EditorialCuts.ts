// Frame-accurate camera edits; no remount, action reset, or voice discontinuity.
export const editorialIndex = (frame:number, cuts?:readonly number[]):number =>
  (cuts??[]).reduce((n, boundary)=>n+(frame>=boundary?1:0),0);
export const editorialScale = (frame:number,cuts?:readonly number[],strength=1):number =>
  1+([0,.13,.035,.105][editorialIndex(frame,cuts)%4])*strength;
