import React,{useState,useEffect} from 'react';
import {View,Text,Pressable} from 'react-native';

export default function FieldOutlook({open,site,historyOnly=false}){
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
          if(active && (historyOnly || data.month===month) && data.markets){
            setReport(data);
            return;
          }
        }catch{}
      }
    }
    refresh();
    return ()=>{active=false};
  },[site,historyOnly]);
  if(historyOnly) return report ? <MarketHistory report={report} open={open} site={site}/> : null;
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

function MarketHistory({report, open, site}) {
  const [selected, select] = useState('Kabwe');
  const [expanded, expand] = useState(false);
  const markets = Object.keys(report.markets).filter(name =>
    Object.values(report.markets[name].history || {}).some(price => Number.isFinite(price) && price > 0)
  ).sort();
  if (!markets.length) return null;
  const market = markets.includes(selected) ? selected : markets[0];
  const entries = Object.entries(report.markets[market].history)
    .filter(([,price]) => Number.isFinite(price) && price > 0)
    .sort(([a],[b]) => a.localeCompare(b)).slice(-6);
  const maximum = Math.max(...entries.map(([,price]) => price));
  const [latest, price] = entries[entries.length - 1];
  const dateLabel = month => new Date(month + '-01T00:00Z').toLocaleString('en-ZM',
    {month:'short', year:'numeric', timeZone:'UTC'});
  return <View style={{backgroundColor:'#143b2f', borderRadius:18, padding:16, gap:12}}>
    <Text style={{color:'white', fontWeight:'600'}}>White maize · Retail price</Text>
    <Pressable accessibilityRole="button" accessibilityState={{expanded}}
      onPress={() => expand(!expanded)} style={{paddingVertical:12}}>
      <Text style={{color:'#defb78', fontSize:16}}>{market} · {expanded ? 'Close list' : 'Change market'}</Text>
    </Pressable>
    {expanded && <View style={{flexDirection:'row', flexWrap:'wrap'}}>
      {markets.map(name => <Pressable key={name} accessibilityRole="button"
        accessibilityState={{selected:market===name}} style={{padding:14}}
        onPress={() => {select(name); expand(false)}}>
        <Text style={{color:market===name ? '#defb78' : 'white'}}>{name}</Text>
      </Pressable>)}
    </View>}
    <Text style={{fontSize:22, fontWeight:'700', color:'white'}}>K{price.toFixed(2)} / kg</Text>
    <Text style={{color:'#e0ede5'}}>Last recorded {dateLabel(latest)}</Text>
    <View style={{flexDirection:'row', alignItems:'flex-end'}}>
      {entries.map(([month,value]) => <View key={month} accessible
        accessibilityLabel={dateLabel(month)+' K'+value.toFixed(2)+' per kg'}
        style={{flex:1, alignItems:'center', gap:5}}>
        <Text style={{fontSize:12, color:'white'}}>{value.toFixed(2)}</Text>
        <View style={{width:'70%', height:60*value/maximum, borderRadius:3,
          backgroundColor:month===latest ? '#defb78' : '#a6cdb5'}}/>
        <Text style={{fontSize:12, color:'white'}}>{dateLabel(month).split(' ')[0]}</Text>
      </View>)}
    </View>
    <Pressable accessibilityRole="link" style={{paddingVertical:12}}
      onPress={() => open(site+'prices.html?market='+encodeURIComponent(market)+'#forecast')}>
      <Text style={{color:'#defb78', fontWeight:'700'}}>View forecast</Text>
    </Pressable>
  </View>;
}
