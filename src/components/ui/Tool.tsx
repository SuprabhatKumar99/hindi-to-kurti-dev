import type {ButtonHTMLAttributes} from 'react';
export function Tool({children,...props}:ButtonHTMLAttributes<HTMLButtonElement>){return <button type="button" className="tool" {...props}>{children}</button>}
