import React,{useEffect,useRef,useState} from 'react';
import {Animated,View,Text,StyleSheet,Image,AccessibilityInfo,Easing} from 'react-native';
const letters='UBULIMI'.split('');
const logo=require('./assets/icon.png');
export default function Launch({children}){
 const [visible,setVisible]=useState(true);
 const intro=useRef(new Animated.Value(0)).current;
 const wave=useRef(new Animated.Value(0)).current;
 const glow=useRef(new Animated.Value(0)).current;
 const exit=useRef(new Animated.Value(1)).current;
 const content=useRef(new Animated.Value(0)).current;
 useEffect(()=>{let active=true,animation;
 const timing=(v,toValue,duration)=>Animated.timing(v,{toValue,duration,easing:Easing.inOut(Easing.cubic),useNativeDriver:true});
 AccessibilityInfo.isReduceMotionEnabled().catch(()=>false).then(reduced=>{if(!active)return;if(reduced){content.setValue(1);setVisible(false);return}
 animation=Animated.sequence([
 Animated.parallel([timing(intro,1,440),timing(wave,1,850),Animated.sequence([Animated.delay(160),timing(glow,1,390),timing(glow,0,300)])]),
 Animated.delay(180),
 Animated.parallel([timing(exit,0,300),timing(content,1,300)])
 ]);
 animation.start(({finished})=>{if(active&&finished)setVisible(false)});
 });return()=>{active=false;animation?.stop()};
 },[intro,wave,glow,exit,content]);
 return <View style={s.root}><Animated.View style={{flex:1,opacity:content}} accessibilityElementsHidden={visible} importantForAccessibility={visible?'no-hide-descendants':'auto'}>{children}</Animated.View>{visible&&<Animated.View style={[s.overlay,{opacity:exit}]} accessibilityLabel="Opening Ubulimi"><View pointerEvents="none" style={s.halo}/><Animated.View style={[s.center,{opacity:intro}]}><Animated.View style={[s.logoShell,{transform:[{scale:intro.interpolate({inputRange:[0,1],outputRange:[.96,1]})}]}]}><Image source={logo} style={s.logo} resizeMode="contain" accessibilityLabel="Ubulimi logo"/></Animated.View><View style={s.word} accessible accessibilityLabel="UBULIMI">{letters.map((letter,i)=>{const start=i*.075;return <Animated.View key={i} style={{transform:[{translateY:wave.interpolate({inputRange:[0,start+.02,start+.15,start+.38,1],outputRange:[0,0,-5,0,0]})}]}}><Animated.Text accessible={false} style={[s.letter,s.shine,{opacity:glow}]}>{letter}</Animated.Text><Text accessible={false} style={s.letter}>{letter}</Text></Animated.View>})}</View><View style={s.line}/><Text style={s.tag}>Grow with the right market.</Text></Animated.View><Animated.View style={[s.footer,{opacity:intro}]}><Text style={s.credit}>Developed by Felix Daka</Text></Animated.View></Animated.View>}</View>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#102d1e'},overlay:{...StyleSheet.absoluteFillObject,backgroundColor:'#102d1e',justifyContent:'center',alignItems:'center',overflow:'hidden'},halo:{position:'absolute',width:270,height:270,borderRadius:135,backgroundColor:'#225d3b25'},center:{alignItems:'center',gap:19,padding:24},logoShell:{width:128,height:128,borderRadius:28,backgroundColor:'#fff',overflow:'hidden'},logo:{width:'100%',height:'100%'},word:{flexDirection:'row',gap:2},letter:{fontSize:36,fontWeight:'700',color:'#fff8dd'},shine:{position:'absolute',top:0,left:0,color:'#fff8dd',textShadowColor:'#f2c64d',textShadowOffset:{width:0,height:0},textShadowRadius:14},line:{width:28,height:2,borderRadius:1,backgroundColor:'#f2c64d'},tag:{color:'#d9e6d7',fontSize:13,textAlign:'center'},footer:{position:'absolute',bottom:50,alignItems:'center'},credit:{fontSize:11,color:'#b7cbb9',letterSpacing:.6}});
