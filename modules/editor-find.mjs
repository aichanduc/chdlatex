// Literal search (including characters special to TeX and regular expressions).
export function findText(source,query,{from=0,backward=false}={}){
 if(!query)return -1;
 if(backward){const found=from>=0?source.lastIndexOf(query,from):-1;return found===-1?source.lastIndexOf(query):found;}
 const found=source.indexOf(query,from);
 return found===-1?source.indexOf(query):found;
}
export function countText(source,query){
 if(!query)return 0;
 let count=0,at=0;
 while((at=source.indexOf(query,at))!==-1){count++;at+=query.length}
 return count;
}
