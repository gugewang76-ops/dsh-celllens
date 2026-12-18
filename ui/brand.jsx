import React from 'react'
import logo from '../assets/icon.svg'
export const mark='data:image/svg+xml,'+encodeURIComponent(logo)
export function Logo({size=36}){return <img src={mark} width={size} height={size} alt="" style={{width:size,height:size,flexShrink:0}}/>}
const paths={
 search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M15.5 15.5 21 21',
 protein:'M8 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 1a3 3 0 1 1-6 0 3 3 0 1 1 6 0m-7 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 7h8M6 10l4.5 5.5M17.4 11 14 15',
 cell:'M21 10c2 6-4 12-11 11C3 20 1 12 4 7S18 1 21 10ZM15 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 7h.1M6 15h.1',
 location:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 2v4M2 12h4M12 18v4M18 12h4',
 compare:'M4 3h6v18H4ZM14 3h6v18h-6ZM4 10h6M14 15h6',
 more:'M9 5l7 7-7 7',down:'m5 9 7 7 7-7',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M6 18 18 6',
 file:'M5 3h10l4 4v14H5ZM14 3v5h5M9 12h6M9 16h5',filter:'M3 6h8M15 6h6M3 12h2M9 12h12M3 18h12M19 18h2M11 4v4M5 10v4M15 16v4',
 arrow:'M4 12h16m-6-6 6 6-6 6',download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 photo:'M3 4h18v16H3ZM3 16l6-6 9 10M13 14l3-3 5 5M17 8h.1',
 link:'M10 14l4-4M9 8l2-2a5 5 0 0 1 7 7l-2 2M15 16l-2 2a5 5 0 0 1-7-7l2-2',
 check:'m4 12 5 5L20 6',sort:'M7 4v16l-4-4M17 20V4l4 4',save:'M5 3h14v18l-7-5-7 5Z',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 7h.1',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 external:'M14 4h6v6M20 4 10 14M10 5H4v15h15v-6',
 database:'M20 6a8 3 0 1 1-16 0 8 3 0 1 1 16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
 dot:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',undo:'M4 5v6h6M4 11a8 8 0 1 1 1 6',chart:'M4 20V4M4 20h17M9 16V8M14 16V4M19 16v-6',
 chat:'M3 4h18v13H9l-5 4v-4H3ZM7 9h10M7 13h6'
}
export function Icon({i,s=17}){return <svg aria-hidden="true" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d={paths[i]}/></svg>}
