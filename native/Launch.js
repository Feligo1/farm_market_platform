import {useMedia} from './Media';
import React,{useEffect,useRef,useState} from 'react';
import {Animated,View,Text,StyleSheet,Image,AccessibilityInfo,Easing} from 'react-native';
const wordmark=require('./assets/wordmark.png');
const compiled=require('./assets/branding.json');

export default function Launch({children}){
 const {appearance}=useMedia();
 const [imageFailed,setImageFailed]=useState(false);
 const [visible,setVisible]=useState(true);
 const launchUrl=appearance?.app_launch_logo_url||appearance?.logo_url||compiled.launchUrl;
 const launchColor=/^#[0-9a-f]{6}$/i.test(appearance?.app_launch_color||'')?appearance.app_launch_color:compiled.launchColor;
 const rgb=launchColor.slice(1).match(/../g).map(x=>parseInt(x,16));
 const dark=(rgb[0]*299+rgb[1]*587+rgb[2]*114)/1000<135;
 const ink=dark?'#d9e6d7':'#35513a';
 const credit=dark?'#b7cbb9':'#647461';
 useEffect(()=>setImageFailed(false),[launchUrl]);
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
 return <View style={s.root}><Animated.View style={{flex:1,opacity:content}} accessibilityElementsHidden={visible} importantForAccessibility={visible?'no-hide-descendants':'auto'}>{children}</Animated.View>{visible&&<Animated.View style={[s.overlay,{opacity:exit,backgroundColor:launchColor}]} accessibilityLabel="Opening Ubulimi"><View pointerEvents="none" style={s.halo}/><Animated.View style={[s.center,{opacity:intro}]}><Animated.View accessible accessibilityLabel="UBULIMI" style={[s.word,{transform:[{translateY:wave.interpolate({inputRange:[0,.25,.5,.75,1],outputRange:[0,-4,2,-1,0]})},{scale:wave.interpolate({inputRange:[0,.5,1],outputRange:[1,1.025,1]})}]}]}><Animated.View pointerEvents="none" style={[s.wordGlow,{opacity:glow.interpolate({inputRange:[0,1],outputRange:[0,.65]})}]}/><Image source={!imageFailed&&launchUrl&&launchUrl!==compiled.launchUrl?{uri:launchUrl}:wordmark} onError={()=>setImageFailed(true)} style={s.wordImage} resizeMode="contain"/></Animated.View><View style={s.line}/><Text style={[s.tag,{color:ink}]}>Grow with the right market.</Text></Animated.View><Animated.View style={[s.footer,{opacity:intro}]}><Text style={[s.credit,{color:credit}]}>Developed by Felix Daka</Text></Animated.View></Animated.View>}</View>
}
const s=StyleSheet.create({root:{flex:1,backgroundColor:'#102d1e'},overlay:{...StyleSheet.absoluteFillObject,backgroundColor:'#102d1e',justifyContent:'center',alignItems:'center',overflow:'hidden'},halo:{position:'absolute',width:270,height:270,borderRadius:135,backgroundColor:'#225d3b25'},center:{alignItems:'center',gap:19,padding:24},logoShell:{width:128,height:128,borderRadius:28,backgroundColor:'#fff',overflow:'hidden'},logo:{width:'100%',height:'100%'},word:{width:260,height:190,justifyContent:'center',alignItems:'center'},wordImage:{width:'100%',height:'100%'},wordGlow:{position:'absolute',width:225,height:65,borderRadius:32,backgroundColor:'#f2c64d30',shadowColor:'#f2c64d',shadowOpacity:1,shadowRadius:24,shadowOffset:{width:0,height:0},elevation:6},letter:{fontSize:36,fontWeight:'700',color:'#fff8dd'},shine:{position:'absolute',top:0,left:0,color:'#fff8dd',textShadowColor:'#f2c64d',textShadowOffset:{width:0,height:0},textShadowRadius:14},line:{width:28,height:2,borderRadius:1,backgroundColor:'#f2c64d'},tag:{color:'#d9e6d7',fontSize:13,textAlign:'center'},footer:{position:'absolute',bottom:50,alignItems:'center'},credit:{fontSize:13,fontWeight:'500',color:'#b7cbb9',letterSpacing:.6}});
