/** ORYNAX / Flubber: frame-addressable 2D morph, fully deterministic for Remotion.
 * Licensed dependency: flubber (MIT), installed in workflow by setup:premium2d.
 */
import React from "react";
import {interpolate as morphPath} from "flubber";
const FORM_A = "M 0 -68 L 28 -23 L 75 -14 L 36 23 L 48 78 L 0 49 L -48 78 L -36 23 L -75 -14 L -28 -23 Z";
const FORM_B = "M 0 -74 C 41 -74 74 -41 74 0 C 74 41 41 74 0 74 C -41 74 -74 41 -74 0 C -74 -41 -41 -74 0 -74 Z";
const MORPH = morphPath(FORM_A, FORM_B, {maxSegmentLength: 5});
const clamp = (n: number) => Math.min(1,Math.max(0,n));
export const MorphInk2D: React.FC<{time: number; at: number; duration?: number; x?: number; y?: number}> =
({time,at,duration=1.25,x=0.5,y=0.47}) => {
  if(time < at) return null;
  const p=clamp((time-at)/Math.max(0.2,duration));
  const eased=p*p*(3-2*p);
  const scale=0.25+1.8*eased;
  const opacity=Math.max(0,0.65-p*0.65);
  return <g transform={`translate(${1080*x} ${1920*y}) scale(${scale})`} opacity={opacity}>
    <path d={MORPH(eased)} fill="#d3b58a" stroke="#392924" strokeWidth={6}/>
  </g>;
};
