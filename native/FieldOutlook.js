import React,{useState,useEffect} from 'react';
import {View,Text,Pressable} from 'react-native';

export default function FieldOutlook({open,site}){
  const [report,setReport]=useState(null);
  const [crop,setCrop]=useState('White maize');
  const [expanded,setExpanded]=useState(false);
  useEffect(()=>{
    let active=true;
    async function refresh(){
      const month=new Date(Date.now()+7200000).toISOString().slice(0,7);
      for(const base of [site,'https://raw.githubusercontent.com/Feligo1/farm_market_platform/main/']){
        try{
          const response=await fetch(base+'maize/outlook.json');
          const data=await response.json();
          if(active && data.month===month && data.markets){
            setReport(data);
            return;
          }
        }catch{}
      }
    }
    refresh();
    return ()=>{active=false};
  },[site]);
  const series=report && (crop==='White maize'?report.markets:report.products?.[crop]);
  return <View style={{marginVertical:14}}>
    {series && <>
      <Text style={{color:'#345e49',fontWeight:'700'}}>{report.month} · Retail estimates per kg</Text>
      <View style={{flexDirection:"row",flexWrap:"wrap",gap:8,marginVertical:8}}>{['White maize','Breakfast Maize Meal','Roller Maize Meal'].map(name=>
        <Pressable key={name} accessibilityRole="button" accessibilityState={{selected:name===crop}} onPress={()=>{setCrop(name);setExpanded(false)}} style={{padding:10,minHeight:44,backgroundColor:crop===name?'#dcece2':'#f3f8f4',borderRadius:8}}>
          <Text style={{color:'#185338',fontWeight:crop===name?'800':'500'}}>{name}</Text>
        </Pressable>)}</View>
      <View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{Object.entries(series).filter(([,row])=>row.forecasts?.some(f=>f.date===report.month)).slice(0,expanded?Infinity:4).map(([market,row])=>{
        const f=row.forecasts?.find(x=>x.date===report.month);
        if(!f)return null;
        return <Pressable key={market} accessibilityRole="link" onPress={()=>open(site+'prices.html?commodity='+encodeURIComponent(crop)+'&market='+encodeURIComponent(market)+'#forecast')} style={{backgroundColor:'#174434',padding:12,flexBasis:"46%",flexGrow:1,borderRadius:12}}>
          <Text style={{color:'white'}}>{market} ↗</Text>
          <Text style={{fontSize:24,fontWeight:'700',color:'#ffdc89'}}>K{f.price.toFixed(2)}</Text>
          <Text style={{color:'white'}}>K{f.low.toFixed(2)} – {f.high.toFixed(2)}</Text>
        </Pressable>;
      })}</View>
      {Object.values(series).filter(row=>row.forecasts?.some(f=>f.date===report.month)).length>4&&
        <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(!expanded)} style={{paddingVertical:14}}>
          <Text style={{color:'#185338',fontWeight:'700'}}>{expanded?'Show fewer markets':'Show all markets'}</Text>
        </Pressable>}
    </>}
    <Text accessibilityRole="link" onPress={()=>open(site+'photography.html')} style={{paddingVertical:12,color:'#436251'}}>Photography credits ↗</Text>
  </View>;
}
