import {useState} from 'react';
export function useHistory<T>(initial:T){
 const [state,setState]=useState({past:[] as T[],present:initial,future:[] as T[]});
 return {value:state.present,canUndo:!!state.past.length,canRedo:!!state.future.length,
 change:(value:T)=>setState(s=>Object.is(s.present,value)?s:{past:[...s.past.slice(-199),s.present],present:value,future:[]}),
 undo:()=>setState(s=>s.past.length?{past:s.past.slice(0,-1),present:s.past[s.past.length-1],future:[s.present,...s.future]}:s),
 redo:()=>setState(s=>s.future.length?{past:[...s.past,s.present],present:s.future[0],future:s.future.slice(1)}:s)};
}
