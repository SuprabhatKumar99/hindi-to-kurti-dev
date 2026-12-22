import {Copy} from 'lucide-react';
import {Tool} from '../ui/Tool';
import type {ReactNode} from 'react';
export function Panel({title,detail,value,copy,children}:{title:string;detail:string;value:string;copy:(s:string)=>void;children?:ReactNode}){return <section className="panel"><div className="panel-head"><div><h2>{title}</h2><small>{detail}</small></div><Tool aria-label={'Copy '+title} disabled={!value} onClick={()=>copy(value)}><Copy size={16}/></Tool></div>{children}</section>}
