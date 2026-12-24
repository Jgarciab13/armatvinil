/* Offline decorations and a short, user-initiated bell phrase. No music-player access. */
(()=>{
 'use strict';
 window.JacobFestive={attach(host,settings={}){
  const options={snow:true,lights:true,bells:true,...settings};
  let context=null,voices=[],closingTimer;
  host.classList.add('jv-festive-host');
  const snow=document.createElement('div');snow.className='jv-snow';snow.setAttribute('aria-hidden','true');
  for(let i=0;i<26;i++){
   const flake=document.createElement('span');flake.textContent=i%3?'❅':'❆';
   flake.style.cssText=`--x:${(i*37+9)%100}%;--size:${10+i%5*3}px;--fall:${10+i%7*1.8}s;--delay:${-i*1.3}s;--drift:${i%2?28:-24}px`;
   snow.append(flake);
  }
  const lights=document.createElement('div');lights.className='jv-lights';lights.setAttribute('aria-hidden','true');
  for(let i=0;i<18;i++){
   const bulb=document.createElement('i');bulb.style.cssText=`--bulb:${['#ff786f','#69d39a','#ffe19d','#8bbfff'][i%4]};--pulse:${2.8+i%4*.5}s;--delay:${-i*.27}s`;lights.append(bulb);
  }
  host.prepend(snow,lights);
  function paint(){host.classList.toggle('jv-has-snow',Boolean(options.snow));host.classList.toggle('jv-has-lights',Boolean(options.lights));}
  function hush(){
   clearTimeout(closingTimer);for(const voice of voices)try{voice.stop();}catch{}voices=[];
   const old=context;context=null;if(old)old.close().catch(()=>{});
  }
  async function ring(){
   hush();
   if(!options.bells||!host.classList.contains('jv-festive-active')||document.hidden||options.isMusicPlaying?.())return false;
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return false;
   let own;
   try{
    own=context=new Audio({latencyHint:'interactive'});await own.resume();
    if(context!==own){own.close().catch(()=>{});return false;}
    if(own.state!=='running'){hush();return false;}
    const master=own.createGain();master.gain.value=.24;master.connect(own.destination);
    const begin=own.currentTime+.025;
    const notes=[[0,1046.5],[.19,1318.5],[.38,1568],[.76,1568],[.95,1318.5],[1.14,2093]];
    for(const [offset,frequency] of notes)for(const [multiple,strength] of [[1,.45],[2.76,.13],[5.4,.035]]){
     const oscillator=own.createOscillator(),gain=own.createGain(),start=begin+offset;
     oscillator.type='sine';oscillator.frequency.value=frequency*multiple;
     gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(strength,start+.006);gain.gain.exponentialRampToValueAtTime(.0001,start+1.15);
     oscillator.connect(gain);gain.connect(master);oscillator.start(start);oscillator.stop(start+1.2);voices.push(oscillator);
    }
    closingTimer=setTimeout(hush,2700);return true;
   }catch{if(context===own)hush();return false;}
  }
  const visibility=()=>{if(document.hidden)hush();};document.addEventListener('visibilitychange',visibility);
  paint();
  return {open(){host.classList.add('jv-festive-active');},close(){host.classList.remove('jv-festive-active');hush();},
   update(next){Object.assign(options,next);paint();if(!options.bells)hush();},ring,hush,
   destroy(){hush();snow.remove();lights.remove();document.removeEventListener('visibilitychange',visibility);}};
 }};
})();
