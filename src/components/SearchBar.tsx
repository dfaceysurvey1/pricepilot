"use client"; 
import { useState } from "react"; 
export default function SearchBar(){ 
 const [q,setQ]=useState(""); 
 return <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search products..." style={{width:"100%",padding:"12px"}}/>; 
} 